# LuminaJS v0.9

Biblioteca JS para transformar qualquer elemento HTML em uma experiência visual imersiva, adicionando efeitos de luz dinâmicos que respondem ao movimento do mouse e touch.

## Instalação

### Via CDN (Recomendado)
```html
<script src="https://cdn.jsdelivr.net/gh/gmasson/luminajs@main/lumina.min.js"></script>
```

### Download Direto
```html
<script src="lumina.min.js"></script>
```

## Uso Básico

Simplesmente adicione o atributo `lumina="true"` a qualquer elemento:

```html
<div lumina="true" class="meu-card">
  <h3>Card com Efeito Lumina</h3>
  <p>Passe o mouse sobre mim!</p>
</div>
```

## Galeria de Efeitos

### Efeitos Clássicos
- **`spotlight`** (padrão) - Destaque radial suave e elegante
- **`shine`** - Brilho radial intenso com maior luminosidade
- **`aura`** - Anel de luz translúcido ao redor do cursor

### Efeitos Dinâmicos com Animação
- **`wave`** - Onda cônica rotativa contínua
- **`fire`** - Chama tremeluzente com movimento orgânico
- **`ripple`** - Ondas concêntricas expansivas como água
- **`laser`** - Feixe laser horizontal com varredura
- **`plasma`** - Energia plasma rotativa e fluida

## Personalização Avançada

### Tipo de Efeito
```html
<div lumina="true" lumina-effect="plasma">Efeito Plasma</div>
```

### Cor Personalizada
```html
<div lumina="true" lumina-color="rgba(255, 0, 255, 0.6)">Cor Magenta</div>
```

### Tamanho do Efeito
```html
<div lumina="true" lumina-size="500px">Efeito Grande</div>
```

### Intensidade do Blur
```html
<div lumina="true" lumina-blur="20px">Blur Intenso</div>
```

### Raio das Bordas
```html
<div lumina="true" lumina-radius="25px">Bordas Arredondadas</div>
```

### Efeito Pulsante
```html
<!-- 2 pulsos por segundo -->
<div lumina="true" lumina-pulse="2">Pulsação Rápida</div>
```

## Exemplos Práticos

### Card Cyberpunk Neon
```html
<div lumina="true" 
     lumina-effect="plasma" 
     lumina-color="rgba(0, 255, 255, 0.8)"
     lumina-pulse="1.5"
     lumina-size="400px">
  <h3>Interface Cyberpunk</h3>
  <p>Tecnologia do futuro</p>
</div>
```

### Botão Fire Elegante
```html
<button lumina="true" 
        lumina-effect="fire" 
        lumina-color="rgba(255, 140, 0, 0.7)"
        lumina-blur="12px"
        lumina-radius="30px">
  Botão Fire
</button>
```

### Card Laser Futurista
```html
<div lumina="true" 
     lumina-effect="laser" 
     lumina-color="rgba(0, 255, 0, 0.9)"
     lumina-size="600px">
  <h3>Tecnologia Laser</h3>
  <p>Precisão absoluta</p>
</div>
```

### Card Ondas Aquáticas
```html
<div lumina="true" 
     lumina-effect="ripple" 
     lumina-color="rgba(0, 150, 255, 0.6)"
     lumina-pulse="0.8">
  <h3>Efeito Aquático</h3>
  <p>Ondas suaves</p>
</div>
```

## API Avançada

### Inicialização Manual
```javascript
// Inicializar manualmente (caso tenha desabilitado auto-init)
lumina.init();
```

### Limpeza de Recursos
```javascript
// Remove todos os event listeners e limpa memória
lumina.destroy();
```

### Re-inicialização
```javascript
// Para elementos adicionados dinamicamente
lumina.destroy();
lumina.init();
```

## Licença

Este projeto está licenciado sob a Licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.
