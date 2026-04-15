import { Configuration } from "openai";

export const configureOpenAI = () => {
  const apiKey = process.env.OPENAI_API_SECRET || process.env.OPEN_AI_SECRET;
  const organization =
    process.env.OPENAI_ORGANIZATION_ID || process.env.OPENAI_ORAGANIZATION_ID;

  const config = new Configuration({
    apiKey,
    organization,
  });
  return config;
};
