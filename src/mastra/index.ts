
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { weatherWorkflow } from './workflows/weather-workflow';
import { educationWorkflow } from './workflows/education-workflow';
import { weatherAgent } from './agents/weather-agent';
import { studentAgent } from './agents/student-agent';
import { teacherAgent } from './agents/teacher-agent';

export const mastra = new Mastra({
  workflows: { weatherWorkflow, educationWorkflow },
  agents: { weatherAgent, studentAgent, teacherAgent },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
