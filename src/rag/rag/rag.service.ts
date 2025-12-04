// src/rag/rag.service.ts

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';
import { AmazonKnowledgeBaseRetriever } from '@langchain/aws';
import { PromptTemplate } from '@langchain/core/prompts';
import {
  RunnablePassthrough,
  RunnableSequence,
} from '@langchain/core/runnables';
import { StringOutputParser } from '@langchain/core/output_parsers';

@Injectable()
export class RagService {
  private chain: RunnableSequence;

  // Inject ConfigService into the constructor
  constructor(private readonly configService: ConfigService) {
    // Retrieve configuration values safely using ConfigService
    const openAiKey = this.configService.getOrThrow<string>('OPENAI_API_KEY');
    const kbId = this.configService.getOrThrow<string>('KNOWLEDGE_BASE_ID');
    const awsRegion = this.configService.getOrThrow<string>('AWS_REGION');

    // 1. Initialize the Generator (ChatGPT)
    const chatGpt = new ChatOpenAI({
      openAIApiKey: openAiKey,
      modelName: 'gpt-4o',
      temperature: 0,
    });

    // 2. Initialize the Retriever (Bedrock Knowledge Base)
    const kbRetriever = new AmazonKnowledgeBaseRetriever({
      knowledgeBaseId: kbId,
      region: awsRegion,
      topK: 5,
    });

    // 3. Define the Prompt Template (Crucial for RAG)
    const prompt = PromptTemplate.fromTemplate(
      `You are an expert assistant. Use ONLY the following retrieved context to answer the question. 
      If the answer is not in the context, state that clearly and do not make up information.

      --- CONTEXT ---
      {context}
      
      --- QUESTION ---
      {question}`,
    );

    // 4. Create the Hybrid RAG Chain using LCEL
    this.chain = RunnableSequence.from([
      {
        // Retrieval step: Use KB to fetch relevant documents
        context: (input: { question: string }) =>
          kbRetriever
            .invoke(input.question)
            .then((docs) => docs.map((doc) => doc.pageContent).join('\n\n')),
        question: new RunnablePassthrough(),
      },
      prompt, // Pass context to the prompt template
      chatGpt, // Pass the formatted prompt to the generator
      new StringOutputParser(),
    ]);
  }

  query(query: string): Promise<string> {
    return this.chain.invoke({ question: query });
  }
}
