import type { DatabaseMode } from './config/db.js';
import { AuthController } from './controllers/AuthController.js';
import { DashboardController } from './controllers/DashboardController.js';
import { NotesController } from './controllers/NotesController.js';
import { ProgressController } from './controllers/ProgressController.js';
import { SarvamController } from './controllers/SarvamController.js';
import { TopicController } from './controllers/TopicController.js';
import { TutorController } from './controllers/TutorController.js';
import { SarvamCurriculumProvider } from './integrations/sarvam/CurriculumProvider.js';
import { SarvamDocumentProvider } from './integrations/sarvam/DocumentProvider.js';
import { SarvamSpeechProvider } from './integrations/sarvam/SpeechProvider.js';
import { SarvamTranslationProvider } from './integrations/sarvam/TranslationProvider.js';
import {
  MemoryProgressRepository,
  MemoryTopicRepository,
  MemoryUserRepository,
} from './repositories/memory/MemoryRepositories.js';
import {
  MongoProgressRepository,
  MongoTopicRepository,
  MongoUserRepository,
} from './repositories/mongo/MongoRepositories.js';
import { AuthService } from './services/AuthService.js';
import { DashboardService } from './services/DashboardService.js';
import { ProgressService } from './services/ProgressService.js';
import { QueryUnderstandingService } from './services/QueryUnderstandingService.js';
import { SpeechService } from './services/SpeechService.js';
import { TopicService } from './services/TopicService.js';
import { TutorService } from './services/TutorService.js';

/**
 * Dependency Injection composition root (Dependency Inversion Principle).
 * Wires concrete repositories (MongoDB or In-Memory) and Sarvam providers into services & controllers.
 */
export function buildContainer(dbMode: DatabaseMode) {
  const userRepo = dbMode === 'mongodb' ? new MongoUserRepository() : new MemoryUserRepository();
  const topicRepo = dbMode === 'mongodb' ? new MongoTopicRepository() : new MemoryTopicRepository();
  const progressRepo =
    dbMode === 'mongodb' ? new MongoProgressRepository() : new MemoryProgressRepository();

  const curriculumProvider = new SarvamCurriculumProvider();
  const documentProvider = new SarvamDocumentProvider();
  const speechProvider = new SarvamSpeechProvider();
  const translationProvider = new SarvamTranslationProvider();

  const authService = new AuthService(userRepo, progressRepo, topicRepo);
  const topicService = new TopicService(userRepo, topicRepo, progressRepo, curriculumProvider);
  const dashboardService = new DashboardService(
    userRepo,
    progressRepo,
    topicService,
    curriculumProvider,
    documentProvider
  );
  const tutorService = new TutorService(curriculumProvider);
  const queryUnderstandingService = new QueryUnderstandingService(
    translationProvider,
    curriculumProvider
  );
  const speechService = new SpeechService(
    speechProvider,
    translationProvider,
    curriculumProvider,
    queryUnderstandingService
  );
  const progressService = new ProgressService(userRepo, progressRepo);

  return {
    controllers: {
      auth: new AuthController(authService),
      dashboard: new DashboardController(dashboardService),
      notes: new NotesController(dashboardService),
      topic: new TopicController(topicService),
      tutor: new TutorController(tutorService),
      sarvam: new SarvamController(speechService),
      progress: new ProgressController(progressService),
    },
  };
}

export type AppContainer = ReturnType<typeof buildContainer>;
