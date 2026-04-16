# Documentação de Implementação: Chamada de Senha por Voz

Este documento detalha as alterações realizadas para implementar a funcionalidade de sintetização de voz (Text-to-Speech) no Painel de Senhas.

## 1. Descrição da Funcionalidade
O painel agora é capaz de anunciar a senha e o local de atendimento por áudio. A voz é disparada automaticamente após 800ms do sinal sonoro (bip), garantindo clareza na comunicação.

## 2. Alterações nos Componentes

### 2.1 TicketsComponent (`tickets.component.ts`)
- **Estado de Configuração**: Adicionada propriedade `voiceEnabled` para permitir que o usuário ative ou desative a fala.
- **Persistência**: A preferência do usuário é salva no `localStorage`, permanecendo ativa mesmo após recarregar a página.
- **Método `speakTicket(ticket)`**: 
    - Utiliza a API `window.speechSynthesis`.
    - Implementa lógica de seleção inteligente de voz, priorizando vozes de alta qualidade (Google ou vozes "Natural" da Microsoft).
    - Formata o código da senha (ex: "A 1 0 1") para que cada caractere seja pronunciado individualmente, melhorando a compreensão.
    - Configurações de `rate` (velocidade: 0.9) e `pitch` (tom: 1.0).
- **Integração**: O método `triggerNotification()` foi atualizado para coordenar a animação visual, o bip sonoro e a chamada por voz.

### 2.2 Template (`tickets.component.html`)
- **Controle de Interface**: Adicionado um botão no cabeçalho para alternar o estado da voz.
- **Ícones Dinâmicos**: O ícone muda entre `volume_up` e `volume_off` conforme o status da funcionalidade.

## 3. Configurações de Voz (Customização)
Para ajustar a voz, os seguintes parâmetros podem ser modificados no método `speakTicket`:

| Parâmetro | Descrição | Valor Atual |
| :--- | :--- | :--- |
| `rate` | Velocidade da fala (0.1 a 10) | `0.9` |
| `pitch` | Tom da voz (0 a 2) | `1.0` |
| `volume` | Volume da fala (0 a 1) | `1.0` |

### Lógica de Seleção de Voz:
O sistema tenta encontrar vozes na seguinte ordem de preferência:
1. Vozes do Google (Google Português do Brasil)
2. Vozes "Natural" da Microsoft (Microsoft Maria Natural)
3. Qualquer voz configurada como `pt-BR`
4. Primeira voz disponível em Português (`pt`)

## 4. Requisitos de Compatibilidade
- **Navegador**: Requer um navegador moderno com suporte a `Web Speech API` (Chrome, Edge, Safari, Firefox).
- **Sistema Operacional**: As vozes disponíveis dependem das vozes instaladas no Windows/macOS/Linux ou nativas do navegador.

---
*Gerado em: 15 de Abril de 2026*
