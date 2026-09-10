# AI Interview Platform Re-Architecture Plan

## 1. Interview State Machine (FSM)

### States
| State | Description | Allowed To |
| :--- | :--- | :--- |
| **INIT** | Session created, no data yet | PREPARE |
| **PREPARE** | Resume uploaded, analyzing context | DISCOVERY, INTERVIEW_START |
| **DISCOVERY** | Chatting to determine profile | DISCOVERY, CONFIRMATION |
| **CONFIRMATION** | User confirming profile | DISCOVERY, INTERVIEW_START |
| **INTERVIEW_START** | Transition to formal mode | ASKING |
| **ASKING** | AI is generating a question | LISTENING, COMPLETED, ERROR |
| **LISTENING** | Waiting for user audio/text | PROCESSING, ABANDONED |
| **PROCESSING** | Transcribing & Generating response | ASKING, EVALUATING, ERROR |
| **EVALUATING** | Scoring response (Backgroun) | ASKING, COMPLETED |
| **COMPLETED** | Session finished | (Final) |
| **ABANDONED** | User left | (Final) |
| **ERROR** | Critical failure | INIT, ASKING (Retry) |

### Transition Rules
- **Strict Direction**: Cannot go from COMPLETED back to ASKING.
- **Idempotency**: ASKING -> ASKING is allowed (retry).
- **Guard**: AI calls only allowed in PROCESSING, ASKING, PREPARE.

---

## 2. AI Gateway Architecture

### Components
1. **AiGatewayService**: Main entry point.
2. **ProviderAdapters**: Google Gemini, OpenAI (future), generic interface.
3. **SafetyLayer**: PII redaction, output sanitization.
4. **ResilienceLayer**: Retries, Circuit Breaker, Rate Limiting.
5. **Telemetery**: Logging tokens, latency, errors.

### Interface
```typescript
interface IAiGateway {
  generateText(prompt: string, config: AiConfig): Promise<AiResponse>;
  generateAudio(text: string, voice: VoiceConfig): Promise<Buffer>;
  transcribe(audio: Buffer, mime: string): Promise<string>;
}
```

---

## 3. Implementation Steps

### Step 1: Core Definitions
- Create `InterviewState` enum.
- Create `InterviewEvent` enum.
- Implement `InterviewStateMachine` class with proper transitions.

### Step 2: Database Schema
- Update `InterviewSchema` to enforce new states.
- Add `stateHistory` to track transitions.

### Step 3: AI Gateway Implementation
- Extract `GoogleGenAI` and `TTS` logic from `AiService`.
- Create `AiGatewayService` in `src/modules/ai/gateway/`.
- Add retry/fallback wrappers.

### Step 4: Refactor AiService
- Rename to `InterviewService` (or keep `AiService` but clean it).
- Remove direct AI calls.
- Use FSM to validate every `processTurn` call.

---

## 4. Error Recovery Strategy
- **Transient Errors** (Network): Retry 3x with exp backoff.
- **Model Errors** (Safety/Content): Fallback to conversational model or generic prompt.
- **State Errors**: Force transition to ERROR, return safe message to UI, allow user to "Retry".

