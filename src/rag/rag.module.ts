import { Module } from '@nestjs/common';
import { RagService } from './rag/rag.service';
import { RagController } from './rag/rag.controller';

@Module({
  providers: [RagService],
  controllers: [RagController]
})
export class RagModule {}
