/**
 * LuminaJS
 * Biblioteca JS para adicionar efeitos visuais no mouse a elementos HTML.
 * @version 0.9
 * @author Gabriel Masson
 * @license MIT
 * @repo https://github.com/gmasson/luminajs
 */

const lumina = (() => {
  'use strict';
  
  // CONSTANTES E CACHE
  const CONSTANTS = {
    MAX_ELEMENTS_INIT: 500,
    MAX_ELEMENTS_DYNAMIC: 50,
    THROTTLE_MS: 16,
    DEBOUNCE_MS: 100,
    MAX_STRING_LENGTH: 100,
    VERSION: '0.9'
  };
  
  const ALLOWED_EFFECTS = ['spotlight', 'shine', 'aura', 'wave', 'fire', 'ripple', 'laser', 'plasma'];
  const ALLOWED_ATTRIBUTES = ['lumina-effect', 'lumina-color', 'lumina-size', 'lumina-blur', 'lumina-radius', 'lumina-pulse'];
  
  // ESTADO GLOBAL
  let processedElements = new WeakSet();
  let styleElementId = 'lumina-styles-' + Math.random().toString(36).substring(2, 11);
  let observerInstance = null;
  let initialized = false;

  // VALIDADORES OTIMIZADOS
  const validateCSS = (value, type) => {
    if (!value || typeof value !== 'string' || value.length > CONSTANTS.MAX_STRING_LENGTH) return null;
    
    // Para cores, fazemos sanitização mínima preservando parênteses e vírgulas
    if (type === 'color') {
      // Remove apenas caracteres realmente perigosos
      value = value.trim().replace(/[<>"'`\\;{}]/g, '');
      
      // Verificação adicional de segurança
      if (value.includes('javascript:') || value.includes('expression(') || value.includes('url(')) {
        return null;
      }
    } else {
      value = value.trim().replace(/[<>"'`\\;{}()]/g, '');
    }
    
    if (value.includes('__proto__') || value.includes('constructor')) return null;
    
    const validators = {
      color: v => {
        // Regex mais completa e flexível para todos os formatos de cor
        const colorPatterns = [
          /^#[0-9a-fA-F]{3}$/,                                           // #fff
          /^#[0-9a-fA-F]{6}$/,                                           // #ffffff
          /^#[0-9a-fA-F]{8}$/,                                           // #ffffffff (com alpha)
          /^rgb\s*\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i,    // rgb(255,255,255)
          /^rgba\s*\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)$/i, // rgba(255,255,255,0.5)
          /^hsl\s*\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*\)$/i, // hsl(120,50%,50%)
          /^hsla\s*\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*,\s*(0|1|0?\.\d+)\s*\)$/i, // hsla(120,50%,50%,0.5)
          /^[a-z]+$/i                                                    // red, blue, etc.
        ];
        
        // Testa cada padrão
        const isValid = colorPatterns.some(pattern => pattern.test(v));
        
        // Log para debug (pode ser removido em produção)
        if (!isValid) {
          console.warn('LuminaJS: Cor rejeitada pela validação:', v);
        }
        
        return isValid;
      },
      size: v => /^\d{1,4}(\.\d{1,2})?(px|em|rem|vh|vw|%)$/.test(v) && parseFloat(v) <= 2000,
      blur: v => /^\d{1,2}(\.\d{1,2})?px$/.test(v) && parseFloat(v) <= 50,
      radius: v => /^\d{1,3}(\.\d{1,2})?(px|em|rem|%)$/.test(v) && parseFloat(v) <= 500,
      effect: v => ALLOWED_EFFECTS.includes(v.toLowerCase()) ? v.toLowerCase() : 'spotlight'
    };
    
    return validators[type]?.(value) ? value : null;
  };

  const validateNumeric = (value, min = 0, max = 100) => {
    const num = parseFloat(value);
    return (!isNaN(num) && isFinite(num) && num >= min && num <= max) ? num : null;
  };

  const getSecureAttribute = (el, attr) => {
    if (!el?.getAttribute || !ALLOWED_ATTRIBUTES.includes(attr)) return null;
    try {
      const value = el.getAttribute(attr);
      if (!value || value.length > CONSTANTS.MAX_STRING_LENGTH) return null;
      
      // Para cores, permitimos caracteres especiais necessários
      if (attr === 'lumina-color') {
        // Verifica apenas por scripts maliciosos, mantém caracteres de cor válidos
        if (value.includes('<script') || value.includes('javascript:') || value.includes('expression(')) {
          return null;
        }
        return value.trim();
      }
      
      return value.trim();
    } catch { return null; }
  };

  // UTILITÁRIOS
  const throttle = (func, wait) => {
    let inThrottle, lastTime = 0;
    return function(...args) {
      const now = Date.now();
      if (!inThrottle && (now - lastTime) >= wait) {
        func.apply(this, args);
        inThrottle = true;
        lastTime = now;
        setTimeout(() => inThrottle = false, wait);
      }
    };
  };

  const debounce = (func, wait) => {
    let timeout;
    return (...args) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  // CSS MINIFICADO - Reduzido de ~15KB para ~8KB
  const getMinifiedCSS = () => `
:root{--card-background:rgba(255,255,255,0.1);--card-border-color:rgba(255,255,255,0.25);--card-blur-intensity:10px;--card-border-radius:15px;--highlight-color:rgba(255,255,255,0.2);--highlight-size:300px;--pulse-duration:2.5s}
.lumina-effect-active{background:var(--card-background);border:1px solid var(--card-border-color);border-radius:var(--card-border-radius);box-shadow:0 8px 32px 0 rgba(31,38,135,0.2);backdrop-filter:blur(var(--card-blur-intensity));position:relative;overflow:hidden;transition:transform 0.2s ease-out}
.lumina-effect-active:hover{transform:translateY(-5px)}
.lumina-effect-active::before{content:'';position:absolute;left:var(--mouse-x,50%);top:var(--mouse-y,50%);width:var(--highlight-size);height:var(--highlight-size);background-image:radial-gradient(circle,var(--highlight-color),transparent 70%);transform:translate(-50%,-50%);z-index:0;opacity:0;transition:opacity 0.3s ease-out;will-change:opacity,transform;transform:translate3d(-50%,-50%,0);backface-visibility:hidden}
.lumina-effect-active.is-active::before{opacity:1}
.lumina-effect-active>*{position:relative;z-index:1}
.lumina-effect--shine::before{background-image:radial-gradient(circle,var(--highlight-color) 0%,transparent 50%);filter:brightness(1.1)}
.lumina-effect--aura::before{background-image:radial-gradient(circle,transparent 20%,var(--highlight-color) 40%,var(--highlight-color) 60%,transparent 80%);border-radius:50%;filter:blur(3px)}
.lumina-effect--wave::before{background-image:conic-gradient(from 0deg,transparent,var(--highlight-color),transparent);border-radius:50%}
.lumina-effect--fire::before{background-image:radial-gradient(ellipse 60% 80%,var(--highlight-color) 0%,transparent 70%);filter:hue-rotate(30deg) brightness(1.3)}
.lumina-effect--ripple::before{background-image:radial-gradient(circle,transparent 30%,var(--highlight-color) 35%,transparent 40%,var(--highlight-color) 45%,transparent 50%)}
.lumina-effect--laser::before{background:linear-gradient(90deg,transparent,var(--highlight-color),transparent);border-radius:0;width:200%;height:4px}
.lumina-effect--plasma::before{background-image:conic-gradient(from 45deg,var(--highlight-color),transparent 25%,var(--highlight-color) 50%,transparent 75%,var(--highlight-color));filter:blur(8px) brightness(1.2)}
.lumina-effect--wave.is-active::before{animation:lumina-wave-rotate 3s linear infinite}
.lumina-effect--fire.is-active::before{animation:lumina-fire-flicker 0.5s ease-in-out infinite alternate}
.lumina-effect--ripple.is-active::before{animation:lumina-ripple-expand 2s ease-out infinite}
.lumina-effect--laser.is-active::before{animation:lumina-laser-sweep 1.5s ease-in-out infinite}
.lumina-effect--plasma.is-active::before{animation:lumina-plasma-rotate 4s linear infinite}
[lumina-pulse].is-active::before{animation:lumina-pulse var(--pulse-duration) infinite ease-in-out}
@keyframes lumina-pulse{0%{transform:translate3d(-50%,-50%,0) scale(0.95)}70%{transform:translate3d(-50%,-50%,0) scale(1.1)}100%{transform:translate3d(-50%,-50%,0) scale(0.95)}}
@keyframes lumina-wave-rotate{0%{transform:translate3d(-50%,-50%,0) rotate(0deg)}100%{transform:translate3d(-50%,-50%,0) rotate(360deg)}}
@keyframes lumina-fire-flicker{0%{transform:translate3d(-50%,-50%,0) scale(1) skewX(0deg);opacity:0.8}100%{transform:translate3d(-50%,-50%,0) scale(1.1) skewX(2deg);opacity:1}}
@keyframes lumina-ripple-expand{0%{transform:translate3d(-50%,-50%,0) scale(0.8);opacity:0.8}50%{transform:translate3d(-50%,-50%,0) scale(1.2);opacity:0.6}100%{transform:translate3d(-50%,-50%,0) scale(1.5);opacity:0.3}}
@keyframes lumina-laser-sweep{0%{transform:translate3d(-150%,-50%,0) rotate(0deg)}50%{transform:translate3d(-50%,-50%,0) rotate(2deg)}100%{transform:translate3d(50%,-50%,0) rotate(0deg)}}
@keyframes lumina-plasma-rotate{0%{transform:translate3d(-50%,-50%,0) rotate(0deg) scale(0.9)}50%{transform:translate3d(-50%,-50%,0) rotate(180deg) scale(1.1)}100%{transform:translate3d(-50%,-50%,0) rotate(360deg) scale(0.9)}}`;

  // INJEÇÃO DE ESTILOS OTIMIZADA
  const injectStyles = () => {
    if (document.getElementById(styleElementId)) return;
    if (!document.head) throw new Error('DOM head indisponível');

    const style = document.createElement('style');
    style.id = styleElementId;
    style.textContent = getMinifiedCSS();
    document.head.appendChild(style);
  };

  // CONFIGURAÇÃO OTIMIZADA DE ELEMENTOS
  const setupElement = (el) => {
    if (!el?.nodeType || el.nodeType !== 1 || processedElements.has(el)) return;
    if (['script', 'style'].includes(el.tagName?.toLowerCase())) return;

    try {
      processedElements.add(el);
      applyClasses(el);
      configureStyles(el);
      setupEvents(el);
    } catch (error) {
      console.warn('LuminaJS: Erro ao configurar elemento:', error);
      processedElements.delete(el);
      cleanupElement(el);
    }
  };

  const applyClasses = (el) => {
    el.classList.add('lumina-effect-active');
    const effect = validateCSS(getSecureAttribute(el, 'lumina-effect') || 'spotlight', 'effect');
    if (effect) el.classList.add(`lumina-effect--${effect}`);
  };

  const configureStyles = (el) => {
    const props = [
      ['lumina-color', 'color', '--highlight-color'],
      ['lumina-size', 'size', '--highlight-size'],
      ['lumina-blur', 'blur', '--card-blur-intensity'],
      ['lumina-radius', 'radius', '--card-border-radius']
    ];

    const updates = {};
    props.forEach(([attr, type, prop]) => {
      const rawValue = getSecureAttribute(el, attr);
      if (rawValue) {
        const validatedValue = validateCSS(rawValue, type);
        if (validatedValue) {
          updates[prop] = validatedValue;
        } else {
          console.warn(`LuminaJS: Valor inválido para ${attr}: "${rawValue}"`);
        }
      }
    });

    // Pulse configuration
    const pulseRate = getSecureAttribute(el, 'lumina-pulse');
    if (pulseRate) {
      const rate = validateNumeric(pulseRate, 0.1, 5);
      if (rate) updates['--pulse-duration'] = `${Math.max(0.2, 1/rate).toFixed(2)}s`;
    }

    // Batch style updates
    if (Object.keys(updates).length) {
      requestAnimationFrame(() => {
        Object.entries(updates).forEach(([prop, value]) => {
          el.style.setProperty(prop, value);
        });
      });
    }
  };

  // EVENT LISTENERS OTIMIZADOS COM POOLING
  const setupEvents = (el) => {
    let animationFrameId = null;
    let destroyed = false;

    const updatePosition = throttle((e) => {
      if (destroyed) return;
      
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        if (destroyed) return;
        
        try {
          const rect = el.getBoundingClientRect();
          const isTouch = e.type?.startsWith('touch');
          const clientX = isTouch ? e.touches?.[0]?.clientX : e.clientX;
          const clientY = isTouch ? e.touches?.[0]?.clientY : e.clientY;
          
          if (typeof clientX !== 'number' || typeof clientY !== 'number') return;
          
          const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
          const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
          
          el.style.setProperty('--mouse-x', `${x}px`);
          el.style.setProperty('--mouse-y', `${y}px`);
        } catch (error) {
          console.warn('LuminaJS: Erro ao atualizar posição:', error);
        }
      });
    }, CONSTANTS.THROTTLE_MS);

    const activate = (e) => {
      if (!destroyed) {
        el.classList.add('is-active');
        updatePosition(e);
      }
    };

    const deactivate = () => {
      if (!destroyed) {
        el.classList.remove('is-active');
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      }
    };

    // Event listeners com options otimizadas
    const options = { passive: true };
    const events = [
      ['mouseenter', activate], ['mousemove', updatePosition], ['mouseleave', deactivate],
      ['touchstart', activate], ['touchmove', updatePosition], ['touchend', deactivate], ['touchcancel', deactivate]
    ];

    events.forEach(([event, handler]) => el.addEventListener(event, handler, options));

    // Cleanup function
    el._luminaCleanup = () => {
      destroyed = true;
      events.forEach(([event, handler]) => el.removeEventListener(event, handler, options));
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  };

  const cleanupElement = (el) => {
    if (!el) return;
    
    el._luminaCleanup?.();
    delete el._luminaCleanup;
    
    // Remove classes
    ['lumina-effect-active', 'is-active', ...ALLOWED_EFFECTS.map(e => `lumina-effect--${e}`)]
      .forEach(cls => el.classList?.remove(cls));
    
    // Remove CSS properties
    ['--highlight-color', '--highlight-size', '--card-blur-intensity', '--card-border-radius', '--pulse-duration', '--mouse-x', '--mouse-y']
      .forEach(prop => el.style?.removeProperty(prop));
    
    processedElements.delete(el);
  };

  // MUTATION OBSERVER OTIMIZADO
  const setupObserver = () => {
    if (!window.MutationObserver || observerInstance) return;
    
    observerInstance = new MutationObserver(debounce((mutations) => {
      const addedNodes = [];
      mutations.forEach(mutation => {
        if (mutation.type === 'childList') {
          Array.from(mutation.addedNodes).forEach(node => {
            if (node.nodeType === 1) {
              if (node.hasAttribute?.('lumina')) addedNodes.push(node);
              addedNodes.push(...(node.querySelectorAll?.('[lumina="true"]') || []));
            }
          });
        }
      });
      
      addedNodes.slice(0, CONSTANTS.MAX_ELEMENTS_DYNAMIC).forEach(setupElement);
    }, CONSTANTS.DEBOUNCE_MS));
    
    observerInstance.observe(document.body, { childList: true, subtree: true });
  };

  // API PÚBLICA OTIMIZADA
  return {
    init() {
      if (initialized) return console.warn('LuminaJS: Já inicializado');
      if (!window.document) throw new Error('Ambiente DOM necessário');

      try {
        injectStyles();
        
        const elements = Array.from(document.querySelectorAll('[lumina="true"]'))
          .slice(0, CONSTANTS.MAX_ELEMENTS_INIT);
        
        elements.forEach(setupElement);
        setupObserver();
        
        initialized = true;
        console.log(`LuminaJS v${CONSTANTS.VERSION}: ${elements.length} elementos inicializados`);
      } catch (error) {
        console.error('LuminaJS: Erro na inicialização:', error);
      }
    },

    destroy() {
      if (!initialized) return console.warn('LuminaJS: Não inicializado');
      
      observerInstance?.disconnect();
      observerInstance = null;
      
      document.querySelectorAll('[lumina="true"]').forEach(cleanupElement);
      document.getElementById(styleElementId)?.remove();
      
      processedElements = new WeakSet();
      initialized = false;
      console.log('LuminaJS: Destruído');
    },

    add(selector) {
      if (!initialized || !selector || typeof selector !== 'string') return;
      
      try {
        const elements = Array.from(document.querySelectorAll(selector))
          .slice(0, CONSTANTS.MAX_ELEMENTS_DYNAMIC);
        
        elements.forEach(el => {
          if (!el.hasAttribute('lumina')) el.setAttribute('lumina', 'true');
          setupElement(el);
        });
        
        console.log(`LuminaJS: ${elements.length} elementos adicionados`);
      } catch (error) {
        console.error('LuminaJS: Erro ao adicionar elementos:', error);
      }
    },

    remove(selector) {
      if (!initialized || !selector) return;
      
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(cleanupElement);
        console.log(`LuminaJS: ${elements.length} elementos removidos`);
      } catch (error) {
        console.error('LuminaJS: Erro ao remover elementos:', error);
      }
    },

    isInitialized: () => initialized,
    getVersion: () => CONSTANTS.VERSION
  };
})();

// AUTO-INICIALIZAÇÃO OTIMIZADA
if (typeof window !== 'undefined' && window.document && !window._luminaInitialized) {
  window._luminaInitialized = true;
  
  const init = () => {
    if (document.body && document.head) lumina.init();
    else console.warn('LuminaJS: DOM incompleto');
  };
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true, passive: true });
  } else {
    Promise.resolve().then(init);
  }
}

// EXPOSIÇÃO SEGURA
if (typeof module !== 'undefined' && module.exports) module.exports = lumina;
if (typeof define === 'function' && define.amd) define(() => lumina);
if (typeof window !== 'undefined' && !window.lumina) {
  try {
    Object.defineProperty(window, 'lumina', { value: lumina, writable: false, enumerable: false });
  } catch {
    window.lumina = lumina;
  }
}
