import { NestFactory } from '@nestjs/core';
import { configure } from './app';
import { BookingsModule } from './bookings/bookings.module';

async function bootstrap() {
  const app = configure(await NestFactory.create(BookingsModule));
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
