import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, validateConfig } from './config/env.config';
import { rateLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { logger, logInfo, logError } from './utils/logger';
import { cleanupService } from './services/cleanup.service';
import analyzeRoutes from './routes/analyze.routes';

/**
 * Express Application Setup
 */
class Server {
  private app: Application;

  constructor() {
    this.app = express();
    this.validateEnvironment();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  /**
   * Validates environment configuration
   */
  private validateEnvironment(): void {
    try {
      validateConfig();
      logInfo('Environment configuration validated');
    } catch (error) {
      logError('Environment validation failed', error);
      process.exit(1);
    }
  }

  /**
   * Sets up Express middleware
   */
  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginEmbedderPolicy: false,
    }));

    // CORS configuration
    this.app.use(cors({
      origin: config.frontendUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }));

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Rate limiting
    this.app.use(rateLimiter);

    // Request logging
    this.app.use((req, res, next) => {
      logInfo(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      next();
    });

    logInfo('Middleware configured');
  }

  /**
   * Sets up API routes
   */
  private setupRoutes(): void {
    // API routes
    this.app.use('/api', analyzeRoutes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: 'GitHub Repository Analyzer API',
        version: '1.0.0',
        endpoints: {
          analyze: 'POST /api/analyze',
          health: 'GET /api/health',
          info: 'GET /api/info',
        },
      });
    });

    logInfo('Routes configured');
  }

  /**
   * Sets up error handling
   */
  private setupErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);

    // Global error handler
    this.app.use(errorHandler);

    logInfo('Error handling configured');
  }

  /**
   * Starts the server
   */
  public start(): void {
    const port = config.port;

    this.app.listen(port, () => {
      logInfo(`Server started successfully`);
      logInfo(`Environment: ${config.nodeEnv}`);
      logInfo(`Port: ${port}`);
      logInfo(`Frontend URL: ${config.frontendUrl}`);
      logInfo(`Groq Model: ${config.groqModel}`);
      logInfo(`Max Repository Size: ${config.maxRepoSizeMB} MB`);
      logInfo(`Rate Limit: ${config.rateLimitMaxRequests} requests per hour`);
      
      // Start scheduled cleanup
      cleanupService.startScheduledCleanup(1800000); // Every 30 minutes
      logInfo('Scheduled cleanup started');
    });

    // Graceful shutdown
    this.setupGracefulShutdown();
  }

  /**
   * Sets up graceful shutdown handlers
   */
  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      logInfo(`${signal} received, starting graceful shutdown`);

      // Stop scheduled cleanup
      cleanupService.stopScheduledCleanup();

      // Cleanup all temporary directories
      await cleanupService.cleanupAll();

      logInfo('Graceful shutdown completed');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      logError('Uncaught Exception', error);
      shutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logError('Unhandled Rejection', reason as Error, { promise });
      shutdown('UNHANDLED_REJECTION');
    });
  }

  /**
   * Gets the Express application instance
   */
  public getApp(): Application {
    return this.app;
  }
}

// Create and start server
const server = new Server();
server.start();

export default server.getApp();

// Made with Bob
