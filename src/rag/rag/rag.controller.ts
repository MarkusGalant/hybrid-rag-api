import { Controller, Get, Query } from '@nestjs/common';
import { RagService } from './rag.service';

@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Get()
  async getResponse(@Query('query') query: string) {
    const answer = await this.ragService.query(query);
    return {
      answer,
      generator: 'ChatGPT (OpenAI)',
      retriever: 'Bedrock Knowledge Base',
    };
  }
}
