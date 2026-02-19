# API Documentation

This document provides comprehensive API documentation for the `leaning-prompt-engineering` application.

## Table of Contents

- [Authentication API](#authentication-api)
- [Ollama API Client](#ollama-api-client)
- [Learning Records CRUD](#learning-records-crud)
- [Learning Module System](#learning-module-system)

---

## Authentication API

Simple user authentication system for local learning environment.

### Types

#### User

```typescript
interface User {
  /** Unique identifier (UUID) */
  id: string;
  /** Username (used for login) */
  username: string;
  /** Account creation time */
  createdAt: Date;
  /** Last login time */
  lastLoginAt: Date;
}
```

#### Session

```typescript
interface Session {
  /** Associated user ID */
  userId: string;
  /** Session creation time */
  createdAt: Date;
  /** Session expiration time */
  expiresAt: Date;
}
```

### AuthService

Main authentication service class.

#### Constructor

```typescript
const authService = new AuthService();
```

Creates a new AuthService instance and automatically restores any existing session from localStorage.

#### Methods

##### `login(username: string): Promise<User>`

Logs in a user. Creates a new account automatically if the username doesn't exist.

**Parameters:**
- `username` - The username to log in with

**Returns:** Promise resolving to the logged-in User object

**Throws:** Error if username is empty

**Example:**
```typescript
const user = await authService.login('johndoe');
console.log(user.id); // UUID
console.log(user.username); // 'johndoe'
```

##### `logout(): Promise<void>`

Logs out the current user and clears the session.

**Example:**
```typescript
await authService.logout();
console.log(authService.isAuthenticated()); // false
```

##### `getCurrentUser(): User | null`

Returns the currently logged-in user.

**Returns:** User object or null if not authenticated

**Example:**
```typescript
const user = authService.getCurrentUser();
if (user) {
  console.log(`Logged in as ${user.username}`);
}
```

##### `isAuthenticated(): boolean`

Checks if a user is currently authenticated.

**Returns:** true if user is logged in with valid session

**Example:**
```typescript
if (authService.isAuthenticated()) {
  // Show main content
} else {
  // Show login form
}
```

##### `validateSession(): boolean`

Validates the current session is not expired.

**Returns:** true if session exists and is not expired

##### `refreshSession(): boolean`

Extends the current session's expiration time by 24 hours.

**Returns:** true if session was successfully refreshed

##### `getSessionRemainingTime(): number`

Gets remaining session time in milliseconds.

**Returns:** Remaining time in ms, or 0 if no session or expired

### Storage Keys

```typescript
const STORAGE_KEYS = {
  USER: 'auth_user',      // Current user info
  SESSION: 'auth_session', // Session info
  USERS: 'users',         // Registered users list
};
```

### Utility Functions

#### `isUser(obj: unknown): obj is User`

Type guard to check if an object is a valid User.

#### `isSession(obj: unknown): obj is Session`

Type guard to check if an object is a valid Session.

#### `isSessionExpired(session: Session): boolean`

Checks if a session has expired.

#### `calculateSessionExpiry(from?: Date): Date`

Calculates session expiry time (24 hours from given date).

---

## Ollama API Client

Client for communicating with the local Ollama LLM server.

### Configuration

```typescript
const OLLAMA_DEFAULT_CONFIG = {
  baseUrl: 'http://localhost:11434',
  connectionTimeoutMs: 10_000,   // 10 seconds
  responseTimeoutMs: 120_000,    // 2 minutes
  maxRetries: 3,
};
```

### Types

#### GenerateRequest

```typescript
interface GenerateRequest {
  /** Model name to use */
  model: string;
  /** Prompt text */
  prompt: string;
  /** Enable streaming response */
  stream?: boolean;
  /** Generation options */
  options?: GenerateOptions;
}

interface GenerateOptions {
  /** Temperature (creativity, 0.0-1.0) */
  temperature?: number;
  /** Top-p sampling */
  top_p?: number;
  /** Maximum tokens to generate */
  max_tokens?: number;
}
```

#### GenerateResponse

```typescript
interface GenerateResponse {
  /** Model name used */
  model: string;
  /** Generated response text */
  response: string;
  /** Whether generation is complete */
  done: boolean;
  /** Context tokens for follow-up requests */
  context?: number[];
  /** Total duration in nanoseconds */
  total_duration?: number;
  /** Model load duration in nanoseconds */
  load_duration?: number;
  /** Number of tokens evaluated */
  eval_count?: number;
  /** Evaluation duration in nanoseconds */
  eval_duration?: number;
}
```

#### OllamaError

```typescript
class OllamaError extends Error {
  readonly code: OllamaErrorCode;
  readonly details?: string;
}

enum OllamaErrorCode {
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  TIMEOUT = 'TIMEOUT',
  INVALID_REQUEST = 'INVALID_REQUEST',
  SERVER_ERROR = 'SERVER_ERROR',
  ABORTED = 'ABORTED',
}
```

### createOllamaClient

Factory function to create an Ollama client instance.

```typescript
function createOllamaClient(config?: OllamaClientConfig): OllamaClientInstance
```

**Parameters:**
- `config` - Optional configuration overrides

**Returns:** OllamaClientInstance

**Example:**
```typescript
// Default configuration
const client = createOllamaClient();

// Custom configuration
const customClient = createOllamaClient({
  baseUrl: 'http://localhost:8080',
  responseTimeoutMs: 60_000,
});
```

### OllamaClient Methods

#### `checkConnection(): Promise<boolean>`

Checks if the Ollama server is accessible.

**Returns:** true if connected, false otherwise

**Example:**
```typescript
const isConnected = await client.checkConnection();
if (!isConnected) {
  console.log('Please start Ollama server');
}
```

#### `listModels(): Promise<string[]>`

Lists available models on the server.

**Returns:** Array of model names

**Throws:** OllamaError on connection failure

**Example:**
```typescript
const models = await client.listModels();
console.log(models); // ['llama2', 'mistral', 'codellama']
```

#### `generate(request: GenerateRequest): Promise<GenerateResponse>`

Generates text using the specified model.

**Parameters:**
- `request` - Generation request parameters

**Returns:** Generation response with complete text

**Throws:** OllamaError on various failures

**Example:**
```typescript
const response = await client.generate({
  model: 'llama2',
  prompt: 'Explain quantum computing in simple terms',
  options: {
    temperature: 0.7,
    max_tokens: 500,
  },
});
console.log(response.response);
```

#### `generateStream(request, onToken, onComplete): Promise<void>`

Generates text with streaming response.

**Parameters:**
- `request` - Generation request parameters
- `onToken` - Callback for each token received
- `onComplete` - Callback when generation completes

**Example:**
```typescript
await client.generateStream(
  { model: 'llama2', prompt: 'Tell me a story' },
  (token) => process.stdout.write(token),
  (response) => console.log('\n\nDone!', response.eval_count, 'tokens')
);
```

#### `abort(): void`

Aborts any in-progress generation request.

**Example:**
```typescript
// Start generation
const promise = client.generate({ model: 'llama2', prompt: 'Long story...' });

// Abort after 5 seconds
setTimeout(() => client.abort(), 5000);

try {
  await promise;
} catch (error) {
  if (error.code === OllamaErrorCode.ABORTED) {
    console.log('Generation was aborted');
  }
}
```

### Error Messages

| Error Code | User-Friendly Message |
|------------|----------------------|
| CONNECTION_FAILED | "Ollama 서버에 연결할 수 없습니다. Ollama가 실행 중인지 확인해주세요." |
| MODEL_NOT_FOUND | "요청한 모델을 찾을 수 없습니다. 설치된 모델을 확인해주세요." |
| TIMEOUT | "응답 시간이 초과되었습니다. 다시 시도해주세요." |
| INVALID_REQUEST | "잘못된 요청입니다. 입력 값을 확인해주세요." |
| SERVER_ERROR | "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요." |
| ABORTED | "요청이 중단되었습니다." |

---

## Learning Records CRUD

CRUD operations for managing user learning records.

### Types

#### LearningCategory

```typescript
enum LearningCategory {
  BASIC = 'basic',           // Basic prompts
  INSTRUCTION = 'instruction', // Instruction-based prompts
  FEW_SHOT = 'few_shot',     // Few-shot prompts
  COT = 'cot',               // Chain of Thought
  ROLEPLAY = 'roleplay',     // Roleplay prompts
  CUSTOM = 'custom',         // Free practice
}
```

#### LearningRecord

```typescript
interface LearningRecord {
  /** Unique identifier (UUID) */
  id: string;
  /** User ID */
  userId: string;

  // Learning content
  /** User's input prompt */
  prompt: string;
  /** LLM response */
  response: string;
  /** Model name used */
  model: string;

  // Metadata
  /** Associated lesson ID (optional) */
  lessonId?: string;
  /** Learning category */
  category: LearningCategory;
  /** Tag list */
  tags: string[];

  // Evaluation
  /** Self-rating (1-5, optional) */
  rating?: number;
  /** Notes (optional) */
  notes?: string;

  // Timestamps
  /** Creation time */
  createdAt: Date;
  /** Last update time */
  updatedAt: Date;
}
```

#### QueryOptions

```typescript
interface QueryOptions {
  /** Filter by category */
  category?: LearningCategory;
  /** Filter by tags (must include all) */
  tags?: string[];
  /** Filter by start date */
  startDate?: Date;
  /** Filter by end date */
  endDate?: Date;
  /** Maximum records to return */
  limit?: number;
  /** Records to skip */
  offset?: number;
  /** Sort field */
  sortBy?: 'createdAt' | 'updatedAt' | 'rating';
  /** Sort order */
  sortOrder?: 'asc' | 'desc';
}
```

### LearningRecordRepository Interface

```typescript
interface LearningRecordRepository {
  create(input: CreateLearningRecordInput): Promise<LearningRecord>;
  findById(id: string): Promise<LearningRecord | null>;
  findByUserId(userId: string, options?: QueryOptions): Promise<LearningRecord[]>;
  search(userId: string, query: string): Promise<LearningRecord[]>;
  count(userId: string): Promise<number>;
  update(id: string, updates: UpdateLearningRecordInput): Promise<LearningRecord>;
  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
}
```

### Factory Functions

#### `createInMemoryRepository(): LearningRecordRepository`

Creates an in-memory repository for testing and development.

**Example:**
```typescript
const repository = createInMemoryRepository();

// Create a record
const record = await repository.create({
  userId: 'user-123',
  prompt: 'What is TypeScript?',
  response: 'TypeScript is a typed superset of JavaScript...',
  model: 'llama2',
  category: LearningCategory.BASIC,
  tags: ['typescript', 'basics'],
});

// Query records
const records = await repository.findByUserId('user-123', {
  category: LearningCategory.BASIC,
  sortBy: 'createdAt',
  sortOrder: 'desc',
  limit: 10,
});

// Search records
const searchResults = await repository.search('user-123', 'typescript');

// Update record
const updated = await repository.update(record.id, {
  rating: 5,
  notes: 'Great explanation!',
});

// Delete record
await repository.delete(record.id);
```

#### `createLocalStorageRepository(): LearningRecordRepository`

Creates a localStorage-based repository for browser persistence.

### Utility Functions

#### `isLearningRecord(obj: unknown): obj is LearningRecord`

Type guard for LearningRecord.

#### `isValidRating(rating: number | undefined): boolean`

Validates rating is 1-5 integer or undefined.

#### `createLearningRecordId(): string`

Generates a unique ID with `lr-` prefix.

---

## Learning Module System

Educational module system for step-by-step prompt engineering learning.

### Types

#### ExerciseType

```typescript
enum ExerciseType {
  FREE_FORM = 'free_form',     // Write freely
  FILL_BLANK = 'fill_blank',   // Fill in blanks
  IMPROVE = 'improve',         // Improve given prompt
  COMPARE = 'compare',         // Compare prompts
}
```

#### ProgressStatus

```typescript
enum ProgressStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}
```

#### LearningModule

```typescript
interface LearningModule {
  /** Unique identifier */
  id: string;
  /** Level (1-4) */
  level: number;
  /** Order within level */
  order: number;
  /** Module title */
  title: string;
  /** Module description */
  description: string;
  /** Learning content */
  content: ModuleContent;
  /** Exercise list */
  exercises: Exercise[];
  /** Estimated time in minutes */
  estimatedMinutes: number;
}

interface ModuleContent {
  /** Concept explanation (Markdown) */
  explanation: string;
  /** Example list */
  examples: Example[];
  /** Tips */
  tips: string[];
  /** Common mistakes */
  commonMistakes: string[];
}

interface Example {
  /** Example title */
  title: string;
  /** Bad prompt example (optional) */
  badPrompt?: string;
  /** Good prompt example */
  goodPrompt: string;
  /** Explanation */
  explanation: string;
  /** Expected output (optional) */
  expectedOutput?: string;
}

interface Exercise {
  /** Unique identifier */
  id: string;
  /** Exercise type */
  type: ExerciseType;
  /** Instructions */
  instruction: string;
  /** Step-by-step hints */
  hints: string[];
  /** Template prompt (for fill-blank, optional) */
  templatePrompt?: string;
  /** Evaluation criteria */
  evaluationCriteria: string[];
}
```

#### UserProgress

```typescript
interface UserProgress {
  /** User ID */
  userId: string;
  /** Module ID */
  moduleId: string;
  /** Progress status */
  status: ProgressStatus;
  /** Start time */
  startedAt: Date;
  /** Completion time (optional) */
  completedAt?: Date;
  /** Exercise progress */
  exerciseProgress: ExerciseProgress[];
  /** Total attempts */
  attempts: number;
  /** Best score (optional) */
  bestScore?: number;
}

interface ExerciseProgress {
  /** Exercise ID */
  exerciseId: string;
  /** Attempt history */
  attempts: UserAttempt[];
  /** Completion status */
  completed: boolean;
}

interface UserAttempt {
  /** User's prompt */
  prompt: string;
  /** LLM response */
  response: string;
  /** Attempt timestamp */
  timestamp: Date;
  /** Self score (1-5, optional) */
  selfScore?: number;
}
```

### Services

#### TemplateSystem

Manages prompt templates and fills in blanks.

```typescript
interface TemplateSystem {
  createTemplate(template: string): PromptTemplate;
  fillTemplate(template: PromptTemplate, values: Record<string, string>): string;
  validateTemplate(template: PromptTemplate): boolean;
}
```

#### ProgressService

Manages user learning progress.

```typescript
interface ProgressService {
  startModule(userId: string, moduleId: string): Promise<UserProgress>;
  getProgress(userId: string, moduleId: string): Promise<UserProgress | null>;
  updateProgress(userId: string, moduleId: string, updates: UpdateUserProgressInput): Promise<UserProgress>;
  completeModule(userId: string, moduleId: string): Promise<UserProgress>;
  getUserProgressList(userId: string): Promise<UserProgress[]>;
}
```

#### EvaluationService

Provides prompt evaluation functionality.

```typescript
interface EvaluationService {
  evaluatePrompt(prompt: string, criteria: string[]): EvaluationResult;
  calculateScore(results: EvaluationResult[]): number;
  generateFeedback(result: EvaluationResult): string;
}
```

#### HintService

Manages hint system for exercises.

```typescript
interface HintService {
  getHint(exerciseId: string, hintIndex: number): string | null;
  getHintCount(exerciseId: string): number;
  revealHint(userId: string, exerciseId: string, hintIndex: number): void;
  getRevealedHints(userId: string, exerciseId: string): number[];
}
```

### Utility Functions

#### `isLearningModule(obj: unknown): obj is LearningModule`

Type guard for LearningModule.

#### `isUserProgress(obj: unknown): obj is UserProgress`

Type guard for UserProgress.

#### `isValidExerciseType(type: string): type is ExerciseType`

Validates ExerciseType value.

#### `isValidProgressStatus(status: string): status is ProgressStatus`

Validates ProgressStatus value.

#### `createModuleId(): string`

Generates unique module ID with `mod-` prefix.

#### `createExerciseId(): string`

Generates unique exercise ID with `ex-` prefix.

#### `createProgressId(): string`

Generates unique progress ID with `prog-` prefix.

---

## Usage Examples

### Complete Authentication Flow

```typescript
import { AuthService } from './auth';

const auth = new AuthService();

// Login (creates account if new user)
const user = await auth.login('student1');
console.log(`Welcome, ${user.username}!`);

// Check authentication status
if (auth.isAuthenticated()) {
  const remaining = auth.getSessionRemainingTime();
  console.log(`Session expires in ${remaining / 1000 / 60} minutes`);
}

// Refresh session before it expires
auth.refreshSession();

// Logout when done
await auth.logout();
```

### Complete Learning Workflow

```typescript
import { createOllamaClient } from './ollama';
import { createLocalStorageRepository } from './learning';
import { LearningCategory } from './learning/types';

const ollama = createOllamaClient();
const records = createLocalStorageRepository();

// Check Ollama connection
const connected = await ollama.checkConnection();
if (!connected) {
  throw new Error('Please start Ollama server');
}

// Get available models
const models = await ollama.listModels();
const model = models[0];

// Generate response
const prompt = 'Explain the concept of recursion';
const response = await ollama.generate({ model, prompt });

// Save learning record
const record = await records.create({
  userId: 'user-123',
  prompt,
  response: response.response,
  model,
  category: LearningCategory.BASIC,
  tags: ['programming', 'concepts'],
});

// Rate the response
await records.update(record.id, {
  rating: 4,
  notes: 'Good explanation with examples',
});
```

---

## Error Handling Best Practices

### Ollama API Errors

```typescript
import { OllamaError, OllamaErrorCode } from './ollama/types';

try {
  const response = await client.generate({ model: 'llama2', prompt: 'Hello' });
} catch (error) {
  if (error instanceof OllamaError) {
    switch (error.code) {
      case OllamaErrorCode.CONNECTION_FAILED:
        // Show connection troubleshooting UI
        break;
      case OllamaErrorCode.MODEL_NOT_FOUND:
        // Suggest installing the model
        break;
      case OllamaErrorCode.TIMEOUT:
        // Offer retry option
        break;
      default:
        // Show generic error message
        console.error(error.message);
    }
  }
}
```

### Repository Errors

```typescript
try {
  await repository.update('non-existent-id', { rating: 5 });
} catch (error) {
  if (error.message.includes('not found')) {
    console.log('Record does not exist');
  }
}
```

---

## TypeScript Support

All modules are fully typed with TypeScript. Import types directly:

```typescript
import type {
  User,
  Session
} from './auth/types';

import type {
  GenerateRequest,
  GenerateResponse,
  OllamaClientConfig
} from './ollama/types';

import type {
  LearningRecord,
  QueryOptions,
  CreateLearningRecordInput
} from './learning/types';

import type {
  LearningModule,
  UserProgress,
  Exercise
} from './module/types';
```
