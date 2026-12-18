import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';

const DURATION_TARGET_CORE_QUESTIONS = {
  15: 6,
  30: 10,
  45: 14,
};

export const getTargetCoreQuestionCount = (durationMinutes) => {
  return DURATION_TARGET_CORE_QUESTIONS[durationMinutes] || 6;
};

const getActiveProvider = () => {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const apiKey = (process.env.LLM_API_KEY || '').trim();
  if (!apiKey || provider === 'mock') {
    return 'mock';
  }
  if (provider === 'openai') return 'openai';
  return 'gemini';
};

const extractJsonObject = (rawText) => {
  if (!rawText) throw new Error('Empty LLM response');
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch) {
      return JSON.parse(fencedMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse JSON from LLM response');
  }
};

const callLLMJson = async (systemPrompt, userPrompt) => {
  const provider = getActiveProvider();
  const apiKey = (process.env.LLM_API_KEY || '').trim();

  if (provider === 'openai') {
    const client = new OpenAI({ apiKey });
    const model = process.env.LLM_MODEL || 'gpt-4o-mini';
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });
    const content = completion.choices?.[0]?.message?.content;
    return extractJsonObject(content);
  }

  if (provider === 'gemini') {
    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = process.env.LLM_MODEL || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
      systemInstruction: systemPrompt,
    });
    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    return extractJsonObject(text);
  }

  return null;
};

const PERSONALITY_PROMPTS = {
  Professional: 'Maintain a calm, objective, courteous, and structured corporate interviewer tone.',
  Friendly: 'Maintain a warm, encouraging, conversational tone while keeping interview standards rigorous.',
  Strict: 'Maintain a direct, incisive, high-bar senior interviewer tone with crisp, no-fluff questioning.',
};

const LANGUAGE_INSTRUCTIONS = {
  'en-US': 'Conduct the entire interview strictly in clear professional English.',
  'hi-IN':
    'Conduct the entire interview strictly in natural Hindi (Devanagari script, using standard English technical terms where natural for engineering interviews, e.g., API, database, React, microservice).',
};

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'MySQL',
  'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'Hibernate', 'Docker',
  'Kubernetes', 'Terraform', 'AWS', 'GCP', 'Azure', 'CI/CD', 'Git', 'Redis', 'Kafka',
  'GraphQL', 'REST', 'Tailwind CSS', 'Next.js', 'Linux', 'Microservices', 'C++', 'Go',
];

const deterministicResumeParse = (rawText) => {
  const lower = rawText.toLowerCase();
  const skills = KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
  if (skills.length === 0) {
    skills.push('Problem Solving', 'Software Development', 'Data Structures');
  }

  const lines = rawText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 18);

  const projects = [];
  const projectMatches = rawText.match(/(?:project|built|developed|engineered|designed)[^.!?]{15,140}/gi) || [];
  projectMatches.slice(0, 3).forEach((snippet, idx) => {
    const matchedTech = skills.filter((s) => snippet.toLowerCase().includes(s.toLowerCase()));
    projects.push({
      title: `Project ${idx + 1}`,
      techStack: matchedTech.length > 0 ? matchedTech.slice(0, 4) : skills.slice(0, 3),
      summary: snippet.trim(),
    });
  });

  if (projects.length === 0 && lines.length > 0) {
    projects.push({
      title: 'Primary Technical Work',
      techStack: skills.slice(0, 4),
      summary: lines[0].slice(0, 180),
    });
  }

  const experience = lines
    .filter((l) => /intern|engineer|developer|worked|experience|company|team/i.test(l))
    .slice(0, 4);

  const education = lines
    .filter((l) => /b\.?tech|b\.?e|m\.?tech|bachelor|master|university|college|degree|gpa/i.test(l))
    .slice(0, 3);

  return {
    skills: [...new Set(skills)].slice(0, 15),
    projects,
    experience,
    education,
  };
};

export const parseResumeProfile = async (extractedText) => {
  const truncated = (extractedText || '').slice(0, 12000);
  const systemPrompt =
    'You are a technical resume parser. Extract structured information and return ONLY valid JSON matching the exact schema.';
  const userPrompt = `Parse this resume text into strict JSON:
{
  "skills": ["string"],
  "projects": [{ "title": "string", "techStack": ["string"], "summary": "string" }],
  "experience": ["string"],
  "education": ["string"]
}

Resume text:
${truncated}`;

  try {
    const parsed = await callLLMJson(systemPrompt, userPrompt);
    if (parsed && Array.isArray(parsed.skills)) {
      return {
        skills: parsed.skills.slice(0, 20),
        projects: Array.isArray(parsed.projects) ? parsed.projects.slice(0, 6) : [],
        experience: Array.isArray(parsed.experience) ? parsed.experience.slice(0, 6) : [],
        education: Array.isArray(parsed.education) ? parsed.education.slice(0, 4) : [],
      };
    }
  } catch (err) {
    console.warn('Resume AI parse fallback triggered:', err.message);
  }

  return deterministicResumeParse(truncated);
};

const translateSimplePrompt = (language, enText, hiText) => {
  return language === 'hi-IN' ? hiText : enText;
};

const DOMAIN_KEYWORD_MAP = {
  'java-developer': ['java', 'spring', 'hibernate', 'jpa', 'maven', 'gradle', 'jvm', 'junit'],
  'python-developer': ['python', 'django', 'flask', 'fastapi', 'pandas', 'numpy', 'celery', 'pytest'],
  'devops-engineer': ['docker', 'kubernetes', 'k8s', 'terraform', 'aws', 'gcp', 'azure', 'ci/cd', 'jenkins', 'github actions', 'linux', 'prometheus', 'grafana', 'nginx'],
  'software-engineer': ['react', 'node', 'javascript', 'typescript', 'java', 'python', 'sql', 'mongodb', 'postgres', 'redis', 'api', 'microservice', 'system'],
};

const findDomainRelevantProjects = (domain, resume) => {
  if (!domain || !resume?.parsedProfile?.projects?.length) return [];
  const slug = (domain.slug || '').toLowerCase();
  if (slug === 'hr-interview') return [];

  const titleTokens = (domain.title || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['developer', 'engineer', 'interview'].includes(w));
  const keywords = [...new Set([...(DOMAIN_KEYWORD_MAP[slug] || []), ...titleTokens])];

  return resume.parsedProfile.projects.filter((proj) => {
    const haystack = `${proj.title || ''} ${(proj.techStack || []).join(' ')} ${proj.summary || ''}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  });
};

export const generateOpeningQuestion = async ({
  interview,
  domain,
  candidateQuestions,
  resume,
  platformConfig,
}) => {
  const mode = interview.mode;
  const { language, personality, difficulty, durationMinutes } = interview.config;
  const targetCore = getTargetCoreQuestionCount(durationMinutes);

  if (mode === 'domain') {
    const firstQ =
      candidateQuestions?.length > 0
        ? candidateQuestions[Math.floor(Math.random() * candidateQuestions.length)]
        : null;

    if (getActiveProvider() === 'mock') {
      const greeting =
        personality === 'Friendly'
          ? translateSimplePrompt(
              language,
              `Welcome! I'm excited to practice with you today for your ${domain?.title || 'Technical'} interview. Let's start with our first question: `,
              `स्वागत है! आज के ${domain?.title || 'तकनीकी'} इंटरव्यू प्रैक्टिस सेशन में आपका स्वागत है। आइए पहले प्रश्न से शुरू करते हैं: `
            )
          : personality === 'Strict'
          ? translateSimplePrompt(
              language,
              `Let's begin the ${domain?.title || 'Technical'} interview directly. Question one: `,
              `आइए ${domain?.title || 'तकनीकी'} इंटरव्यू सीधे शुरू करते हैं। पहला प्रश्न: `
            )
          : translateSimplePrompt(
              language,
              `Hello, welcome to your ${domain?.title || 'Technical'} mock interview. Let's begin with the first question: `,
              `नमस्ते, आपके ${domain?.title || 'तकनीकी'} मॉक इंटरव्यू में स्वागत है। आइए पहले प्रश्न से शुरुआत करते हैं: `
            );

      const fallbackDomainText =
        firstQ?.questionText ||
        translateSimplePrompt(
          language,
          `Could you explain the core architectural principles and best practices you apply as a ${domain?.title || 'Software Engineer'}?`,
          `एक ${domain?.title || 'सॉफ्टवेयर इंजीनियर'} के रूप में आप किन मुख्य सिद्धांतों और बेस्ट प्रैक्टिस का पालन करते हैं?`
        );

      return {
        questionText:
          language === 'hi-IN'
            ? `${greeting}${fallbackDomainText} (कृपया अपने उत्तर को विस्तार से समझाएं।)`
            : `${greeting}${fallbackDomainText}`,
        questionType: 'core',
        sourceQuestionId: firstQ?._id || null,
      };
    }

    try {
      const systemPrompt = `You are an AI Mock Interviewer conducting a ${domain?.title || 'Technical'} domain interview.
${PERSONALITY_PROMPTS[personality]}
${LANGUAGE_INSTRUCTIONS[language]}
STRICT RULES:
- Ask ONLY ONE domain-focused question for ${domain?.title || 'this role'}.
- Do NOT ask generic resume/project walkthrough questions.
- NEVER give hints, answers, or feedback during the interview.
- Return valid JSON: { "questionText": "string" }`;

      const userPrompt = firstQ
        ? `Session setup: Domain="${domain?.title}", Difficulty="${difficulty}", Target core questions=${targetCore}.
Deliver a brief opening greeting followed by this core domain question in ${language}:
"${firstQ.questionText}"`
        : `Session setup: Domain="${domain?.title}", Difficulty="${difficulty}", Target core questions=${targetCore}.
Deliver a brief opening greeting followed by an authentic ${difficulty}-level opening question for a ${domain?.title} interview.`;

      const result = await callLLMJson(systemPrompt, userPrompt);
      if (result?.questionText) {
        return {
          questionText: result.questionText,
          questionType: 'core',
          sourceQuestionId: firstQ?._id || null,
        };
      }
    } catch (err) {
      console.warn('Opening question AI fallback:', err.message);
    }

    return {
      questionText:
        firstQ?.questionText ||
        `What are the core fundamentals and design considerations important for a ${domain?.title || 'Technical'} role?`,
      questionType: 'core',
      sourceQuestionId: firstQ?._id || null,
    };
  }

  // Resume mode opening question
  const profile = resume?.parsedProfile || {};
  const primaryProject = profile.projects?.[0];
  const primarySkill = profile.skills?.[0] || 'software architecture';

  if (getActiveProvider() !== 'mock') {
    try {
      const systemPrompt = `You are an AI Technical Interviewer conducting a resume-based interview.
${PERSONALITY_PROMPTS[personality]}
${LANGUAGE_INSTRUCTIONS[language]}
Admin Resume Guidelines: ${platformConfig?.resumePromptGuidelines || 'Probe architectural trade-offs and real hands-on contributions.'}
STRICT RULES:
- Ask ONLY ONE concise question.
- NEVER reveal answers, hints, or evaluation feedback.
- Return valid JSON: { "questionText": "string" }`;

      const userPrompt = `Candidate parsed resume:
Skills: ${(profile.skills || []).join(', ')}
Projects: ${JSON.stringify(profile.projects || [])}
Experience: ${(profile.experience || []).join('; ')}
Difficulty: ${difficulty}
Generate an opening greeting and the first technical question tailored directly to their primary project or strongest skill.`;

      const result = await callLLMJson(systemPrompt, userPrompt);
      if (result?.questionText) {
        return {
          questionText: result.questionText,
          questionType: 'core',
          sourceQuestionId: null,
        };
      }
    } catch (err) {
      console.warn('Resume opening AI fallback:', err.message);
    }
  }

  const fallbackResumeQuestion = primaryProject
    ? translateSimplePrompt(
        language,
        `Welcome to your resume-based mock interview. Looking at your work on "${primaryProject.title}" (${primaryProject.summary.slice(0, 120)}), can you walk me through the core architecture and the toughest technical trade-off you had to make?`,
        `आपके रेज़्यूमे-आधारित मॉक इंटरव्यू में स्वागत है। आपके प्रोजेक्ट "${primaryProject.title}" को देखते हुए, क्या आप इसकी मुख्य आर्किटेक्चर और आपके द्वारा लिए गए सबसे कठिन तकनीकी निर्णय को समझा सकते हैं?`
      )
    : translateSimplePrompt(
        language,
        `Welcome to your resume-based mock interview. I noticed ${primarySkill} on your resume—can you describe a challenging real-world problem you solved using ${primarySkill} and how you validated your solution?`,
        `आपके रेज़्यूमे-आधारित मॉक इंटरव्यू में स्वागत है। आपके रेज़्यूमे में ${primarySkill} प्रमुख है—क्या आप बता सकते हैं कि आपने ${primarySkill} का उपयोग करके कौन सी कठिन समस्या हल की और उसे कैसे सत्यापित किया?`
      );

  return {
    questionText: fallbackResumeQuestion,
    questionType: 'core',
    sourceQuestionId: null,
  };
};

export const generateNextTurn = async ({
  interview,
  domain,
  nextCandidateQuestion,
  resume,
  platformConfig,
  lastStudentAnswer,
  wasSkipped,
}) => {
  const mode = interview.mode;
  const { language, personality, difficulty, durationMinutes } = interview.config;
  const maxFollowUps = platformConfig?.maxFollowUpsPerQuestion ?? 1;
  const targetCore = getTargetCoreQuestionCount(durationMinutes);

  const coreQuestionsAsked = interview.transcript.filter(
    (entry) => entry.sender === 'ai' && entry.questionType === 'core'
  ).length;

  const canFollowUp =
    !wasSkipped &&
    interview.currentFollowUpCount < maxFollowUps &&
    (lastStudentAnswer || '').trim().split(/\s+/).length >= 4 &&
    (lastStudentAnswer || '').trim().split(/\s+/).length < 45;

  const shouldWrapUp = coreQuestionsAsked >= targetCore && !canFollowUp;

  if (shouldWrapUp) {
    return {
      isCompleted: true,
      questionText: translateSimplePrompt(
        language,
        'Thank you for completing all the questions in this session. I now have everything needed to generate your detailed evaluation report.',
        'इस सेशन के सभी प्रश्नों के उत्तर देने के लिए धन्यवाद। अब आपकी विस्तृत मूल्यांकन रिपोर्ट तैयार की जा रही है।'
      ),
      questionType: 'core',
      sourceQuestionId: null,
      isFollowUp: false,
    };
  }

  // Deterministic/fallback path if no LLM key configured
  if (getActiveProvider() === 'mock') {
    if (canFollowUp) {
      const lastCore = [...interview.transcript]
        .reverse()
        .find((t) => t.sender === 'ai' && t.questionType === 'core');
      const topicHint = (lastStudentAnswer || '').trim().split(/\s+/).slice(0, 6).join(' ');
      return {
        isCompleted: false,
        isFollowUp: true,
        questionType: 'followup',
        sourceQuestionId: null,
        questionText: translateSimplePrompt(
          language,
          `You mentioned "${topicHint}..."—could you go a level deeper on the edge cases, failure handling, or performance trade-offs in that approach?${lastCore ? '' : ''}`,
          `आपने "${topicHint}" का उल्लेख किया—क्या आप इसके एज केस, एरर हैंडलिंग या परफॉर्मेंस ट्रेड-ऑफ को थोड़ा और विस्तार से समझा सकते हैं?`
        ),
      };
    }

    if (mode === 'domain') {
      if (nextCandidateQuestion) {
        return {
          isCompleted: false,
          isFollowUp: false,
          questionType: 'core',
          sourceQuestionId: nextCandidateQuestion._id,
          questionText:
            language === 'hi-IN'
              ? `अगला प्रश्न: ${nextCandidateQuestion.questionText}`
              : nextCandidateQuestion.questionText,
        };
      }

      const relevantProjects = findDomainRelevantProjects(domain, resume);
      if (relevantProjects.length > 0 && coreQuestionsAsked % 4 === 3) {
        const proj = relevantProjects[0];
        return {
          isCompleted: false,
          isFollowUp: false,
          questionType: 'core',
          sourceQuestionId: null,
          questionText: translateSimplePrompt(
            language,
            `Regarding your ${domain?.title || 'domain'} project "${proj.title}" (${(proj.techStack || []).join(', ')}), how did you apply core ${domain?.title || 'engineering'} best practices and handle production edge cases?`,
            `आपके ${domain?.title || 'डोमेन'} से जुड़े प्रोजेक्ट "${proj.title}" में आपने मुख्य तकनीकी सिद्धांतों और एज केस को कैसे संभाला?`
          ),
        };
      }

      return {
        isCompleted: false,
        isFollowUp: false,
        questionType: 'core',
        sourceQuestionId: null,
        questionText: translateSimplePrompt(
          language,
          `As a ${domain?.title || 'Software Engineer'} (${difficulty} level), how do you diagnose bottlenecks, ensure reliability, and structure maintainable architecture?`,
          `${domain?.title || 'सॉफ्टवेयर इंजीनियर'} (${difficulty} स्तर) के रूप में आप परफॉर्मेंस समस्याओं की पहचान कैसे करते हैं और रिलायबिलिटी कैसे सुनिश्चित करते हैं?`
        ),
      };
    }

    // Resume mode mock progression across skills & projects
    const skills = resume?.parsedProfile?.skills || ['system design', 'debugging', 'testing', 'databases'];
    const projects = resume?.parsedProfile?.projects || [];
    const skillPick = skills[coreQuestionsAsked % skills.length] || 'software engineering';
    const projectPick = projects[coreQuestionsAsked % Math.max(projects.length, 1)];

    const resumeTemplatesEn = [
      `On your resume you listed ${skillPick}. How have you applied ${skillPick} in production or project work, and what pitfalls did you have to avoid?`,
      `Focusing on ${projectPick?.title || 'your recent project'}, how would you scale it to handle 10x more concurrent users without degrading latency?`,
      `Tell me about a difficult bug you encountered while working with ${skillPick}. How did you isolate the root cause and verify the fix?`,
      `How did you approach testing, security, and maintainability across the components you built with ${skillPick}?`,
    ];
    const resumeTemplatesHi = [
      `आपके रेज़्यूमे में ${skillPick} शामिल है। आपने इसे अपने प्रोजेक्ट में कैसे लागू किया और किन चुनौतियों का सामना किया?`,
      `${projectPick?.title || 'आपके प्रोजेक्ट'} को 10 गुना अधिक ट्रैफ़िक के लिए स्केल करने के लिए आप आर्किटेक्चर में क्या बदलाव करेंगे?`,
      `${skillPick} के साथ काम करते समय आए किसी कठिन बग को आपने कैसे डीबग और हल किया?`,
      `आपने अपने प्रोजेक्ट में टेस्टिंग, सिक्योरिटी और कोड क्वालिटी कैसे सुनिश्चित की?`,
    ];

    const list = language === 'hi-IN' ? resumeTemplatesHi : resumeTemplatesEn;
    return {
      isCompleted: false,
      isFollowUp: false,
      questionType: 'core',
      sourceQuestionId: null,
      questionText: list[coreQuestionsAsked % list.length],
    };
  }

  // Real LLM path
  try {
    const recentHistory = interview.transcript
      .slice(-8)
      .map((t) => `${t.sender.toUpperCase()} (${t.questionType}${t.isSkipped ? ', SKIPPED' : ''}): ${t.text}`)
      .join('\n');

    const relevantProjects = mode === 'domain' ? findDomainRelevantProjects(domain, resume) : [];

    const systemPrompt = `You are conducting a live ${difficulty} ${mode === 'domain' ? `${domain?.title} Domain` : 'Resume-Based'} mock interview.
${PERSONALITY_PROMPTS[personality]}
${LANGUAGE_INSTRUCTIONS[language]}
${mode === 'resume' ? `Admin Guidelines: ${platformConfig?.resumePromptGuidelines || ''}` : `Domain Focus Rule: Keep all questions strictly anchored in the ${domain?.title} domain. Do NOT ask generic resume/project walkthrough questions unless specifically tying a ${domain?.title} concept to a matching technology project.`}

CRITICAL CONSTRAINTS:
1. NEVER reveal the correct answer, hints, or praise/critique of whether the candidate was right or wrong.
2. Ask ONLY ONE question per turn.
3. Current core questions asked so far: ${coreQuestionsAsked} / ${targetCore}.
4. Current follow-up count for the active core question: ${interview.currentFollowUpCount} / ${maxFollowUps}.
5. If wasSkipped is true OR currentFollowUpCount >= ${maxFollowUps}, you MUST NOT ask a follow-up; move to the next core question (or mark completed if coreQuestionsAsked >= ${targetCore}).
6. Only ask a follow-up if the candidate's answer was brief/shallow or mentioned a specific technical claim worth probing.
7. Return STRICT JSON ONLY:
{
  "action": "followup" | "next_core" | "complete",
  "questionText": "string"
}`;

    const candidateBankPrompt =
      mode === 'domain'
        ? nextCandidateQuestion
          ? `If action is "next_core", base your core question closely on this question from the ${domain?.title} question bank (translated naturally into ${language} if needed): "${nextCandidateQuestion.questionText}"`
          : `If action is "next_core", generate a fresh ${difficulty}-level core question strictly for the ${domain?.title} domain.${
              relevantProjects.length > 0
                ? ` Optional: if appropriate, you may connect one technical question to their ${domain?.title}-relevant project: ${JSON.stringify(relevantProjects[0])}.`
                : ' Do NOT ask about unrelated resume projects.'
            }`
        : `If action is "next_core", generate a fresh core question tailored to the candidate's resume: Skills=${(resume?.parsedProfile?.skills || []).join(', ')}, Projects=${JSON.stringify(resume?.parsedProfile?.projects || [])}, Experience=${(resume?.parsedProfile?.experience || []).join('; ')}. Avoid repeating earlier questions.`;

    const userPrompt = `Recent transcript:
${recentHistory}

Latest candidate action: ${wasSkipped ? '[CANDIDATE SKIPPED THE QUESTION]' : `Answered: "${lastStudentAnswer}"`}
${candidateBankPrompt}`;

    const llmRes = await callLLMJson(systemPrompt, userPrompt);

    if (llmRes?.action === 'complete' || (coreQuestionsAsked >= targetCore && llmRes?.action !== 'followup')) {
      return {
        isCompleted: true,
        isFollowUp: false,
        questionType: 'core',
        sourceQuestionId: null,
        questionText:
          llmRes?.questionText ||
          translateSimplePrompt(
            language,
            'Thank you for completing this mock interview session. Generating your evaluation report now.',
            'यह मॉक इंटरव्यू सेशन पूरा करने के लिए धन्यवाद। आपकी मूल्यांकन रिपोर्ट तैयार की जा रही है।'
          ),
      };
    }

    const chosenFollowUp = llmRes?.action === 'followup' && !wasSkipped && interview.currentFollowUpCount < maxFollowUps;

    return {
      isCompleted: false,
      isFollowUp: chosenFollowUp,
      questionType: chosenFollowUp ? 'followup' : 'core',
      sourceQuestionId: !chosenFollowUp && mode === 'domain' && nextCandidateQuestion ? nextCandidateQuestion._id : null,
      questionText:
        llmRes?.questionText ||
        (nextCandidateQuestion ? nextCandidateQuestion.questionText : 'Could you elaborate on your most complex technical project?'),
    };
  } catch (err) {
    console.warn('Next turn LLM fallback triggered:', err.message);
    if (mode === 'domain') {
      return {
        isCompleted: coreQuestionsAsked >= targetCore,
        isFollowUp: false,
        questionType: 'core',
        sourceQuestionId: nextCandidateQuestion?._id || null,
        questionText:
          nextCandidateQuestion?.questionText ||
          translateSimplePrompt(
            language,
            `In ${domain?.title || 'software engineering'}, how do you handle error recovery, testing, and performance optimization?`,
            `${domain?.title || 'सॉफ्टवेयर इंजीनियरिंग'} में आप एरर रिकवरी, टेस्टिंग और परफॉर्मेंस ऑप्टिमाइज़ेशन कैसे करते हैं?`
          ),
      };
    }
    return {
      isCompleted: coreQuestionsAsked >= targetCore,
      isFollowUp: false,
      questionType: 'core',
      sourceQuestionId: null,
      questionText: translateSimplePrompt(
        language,
        'Can you describe how you debug performance bottlenecks and ensure reliability in your projects?',
        'आप अपने प्रोजेक्ट्स में परफॉर्मेंस समस्याओं को कैसे डीबग करते हैं और विश्वसनीयता कैसे सुनिश्चित करते हैं?'
      ),
    };
  }
};

const computeWeightedScore = (rubric) => {
  const tech = Number(rubric.technicalKnowledge) || 0;
  const prob = Number(rubric.problemSolving) || 0;
  const rel = Number(rubric.answerRelevance) || 0;
  const comm = Number(rubric.communicationSkills) || 0;
  const prof = Number(rubric.professionalism) || 0;

  return Math.round(tech * 0.35 + prob * 0.25 + rel * 0.2 + comm * 0.1 + prof * 0.1);
};

export const buildNeutralMonitoringSummary = (monitoringEvents = []) => {
  const totalTabSwitches = monitoringEvents.filter((e) =>
    ['tab_hidden', 'window_blur'].includes(e.eventType)
  ).length;
  const screenShareInterruptions = monitoringEvents.filter((e) =>
    ['screen_share_ended', 'media_permission_revoked'].includes(e.eventType)
  ).length;

  let reviewNotes = 'Session completed with continuous focus and uninterrupted screen/media sharing.';
  if (totalTabSwitches > 0 || screenShareInterruptions > 0) {
    reviewNotes = `Session indicators recorded ${totalTabSwitches} tab/window focus change(s) and ${screenShareInterruptions} screen/media share interruption(s) for neutral review.`;
  }

  return {
    totalTabSwitches,
    screenShareInterruptions,
    reviewNotes,
  };
};

const deterministicEvaluation = (interview, qaPairs, monitoringSummary) => {
  const answeredPairs = qaPairs.filter((p) => !p.isSkipped && p.studentAnswer.trim().length > 0);
  const totalQuestions = Math.max(qaPairs.length, 1);
  const answerRate = answeredPairs.length / totalQuestions;

  const avgWordCount =
    answeredPairs.length > 0
      ? answeredPairs.reduce((acc, p) => acc + p.studentAnswer.trim().split(/\s+/).length, 0) /
        answeredPairs.length
      : 0;

  const depthFactor = Math.min(1, avgWordCount / 35);
  const baseScore = Math.round(45 + answerRate * 30 + depthFactor * 20);

  const rubricScores = {
    technicalKnowledge: Math.min(100, Math.max(20, baseScore)),
    problemSolving: Math.min(100, Math.max(20, baseScore - 3)),
    answerRelevance: Math.min(100, Math.max(25, Math.round(50 + answerRate * 42))),
    communicationSkills: Math.min(100, Math.max(30, Math.round(55 + depthFactor * 35))),
    professionalism: Math.min(100, Math.max(50, 88 - monitoringSummary.screenShareInterruptions * 5)),
  };

  const overallScore = computeWeightedScore(rubricScores);

  const questionWiseEvaluation = qaPairs.map((pair) => {
    const words = pair.studentAnswer ? pair.studentAnswer.trim().split(/\s+/).length : 0;
    const qScore = pair.isSkipped || words === 0 ? 0 : Math.min(10, Math.max(3, Math.round(3 + (words / 30) * 6)));
    return {
      question: pair.question,
      studentAnswer: pair.isSkipped ? '[Skipped]' : pair.studentAnswer || '[No answer recorded]',
      score: qScore,
      feedback:
        pair.isSkipped || words === 0
          ? 'This question was skipped. Review the expected key points and practice structuring a concise 60-second answer.'
          : words < 18
          ? 'Answer touched on the topic briefly. Strengthen your response by walking through concrete trade-offs, edge cases, and examples.'
          : 'Clear response addressing the question. Adding measurable metrics or architectural trade-offs will make it even stronger.',
      expectedKeyPoints: pair.expectedKeyPoints?.length
        ? pair.expectedKeyPoints
        : ['Clear core concept explanation', 'Practical real-world example or trade-off', 'Edge-case or failure-mode awareness'],
    };
  });

  return {
    overallScore,
    rubricScores,
    strengths:
      answeredPairs.length > 0
        ? [
            `Completed ${answeredPairs.length} out of ${qaPairs.length} questions in ${interview.config.language === 'hi-IN' ? 'Hindi' : 'English'}.`,
            'Maintained structured engagement across the session.',
          ]
        : ['Completed the mock interview setup and session flow.'],
    weaknesses:
      answeredPairs.length < qaPairs.length
        ? ['Some questions were skipped or answered very briefly without technical depth.']
        : ['Responses can benefit from deeper real-world architectural trade-offs and concrete examples.'],
    improvements: [
      'Use a structured framing (Definition -> Architecture/Mechanism -> Trade-offs -> Concrete Example).',
      'Quantify scale, latency, or reliability outcomes whenever discussing past projects.',
    ],
    suggestedTopics: ['System Trade-offs & Edge Cases', 'Concurrency & Performance Profiling', 'Structured STAR Storytelling'],
    questionWiseEvaluation,
    monitoringSummary,
  };
};

export const evaluateInterview = async (interview, expectedPointsByQuestionText = new Map()) => {
  const monitoringSummary = buildNeutralMonitoringSummary(interview.monitoringEvents);

  // Build clean Q&A pairs from transcript
  const qaPairs = [];
  let currentQuestion = null;

  for (const entry of interview.transcript) {
    if (entry.sender === 'ai') {
      if (currentQuestion) {
        qaPairs.push(currentQuestion);
      }
      currentQuestion = {
        question: entry.text,
        studentAnswer: '',
        isSkipped: false,
        expectedKeyPoints: expectedPointsByQuestionText.get(entry.text) || [],
      };
    } else if (entry.sender === 'student' && currentQuestion) {
      currentQuestion.studentAnswer = entry.text;
      currentQuestion.isSkipped = Boolean(entry.isSkipped);
      qaPairs.push(currentQuestion);
      currentQuestion = null;
    }
  }
  if (currentQuestion && interview.transcript.some((t) => t.sender === 'student')) {
    qaPairs.push(currentQuestion);
  }

  if (qaPairs.length === 0) {
    return deterministicEvaluation(interview, [], monitoringSummary);
  }

  if (getActiveProvider() !== 'mock') {
    try {
      const systemPrompt = `You are a Principal Technical Interview Evaluator.
Evaluate the mock interview transcript fairly and objectively.
LANGUAGE FAIRNESS RULE: If the interview was conducted in Hindi (hi-IN), evaluate technical accuracy, clarity, and problem-solving using IDENTICAL technical standards as English—NEVER penalize Hindi phrasing or code-mixed technical terms.

Weighted Rubric (0–100 each):
- technicalKnowledge (35%)
- problemSolving (25%)
- answerRelevance (20%)
- communicationSkills (10%)
- professionalism (10%)

Return STRICT JSON matching this exact schema:
{
  "rubricScores": {
    "technicalKnowledge": number,
    "problemSolving": number,
    "answerRelevance": number,
    "communicationSkills": number,
    "professionalism": number
  },
  "strengths": ["string"],
  "weaknesses": ["string"],
  "improvements": ["string"],
  "suggestedTopics": ["string"],
  "questionWiseEvaluation": [
    {
      "question": "string",
      "studentAnswer": "string",
      "score": number,
      "feedback": "string",
      "expectedKeyPoints": ["string"]
    }
  ]
}`;

      const userPrompt = `Interview Config: ${JSON.stringify(interview.config)}
Mode: ${interview.mode}
Q&A Transcript Pairs:
${JSON.stringify(qaPairs, null, 2)}`;

      const aiReport = await callLLMJson(systemPrompt, userPrompt);
      if (aiReport?.rubricScores) {
        const rubricScores = {
          technicalKnowledge: Math.min(100, Math.max(0, Math.round(aiReport.rubricScores.technicalKnowledge || 0))),
          problemSolving: Math.min(100, Math.max(0, Math.round(aiReport.rubricScores.problemSolving || 0))),
          answerRelevance: Math.min(100, Math.max(0, Math.round(aiReport.rubricScores.answerRelevance || 0))),
          communicationSkills: Math.min(100, Math.max(0, Math.round(aiReport.rubricScores.communicationSkills || 0))),
          professionalism: Math.min(100, Math.max(0, Math.round(aiReport.rubricScores.professionalism || 0))),
        };
        const overallScore = computeWeightedScore(rubricScores);

        return {
          overallScore,
          rubricScores,
          strengths: Array.isArray(aiReport.strengths) ? aiReport.strengths : [],
          weaknesses: Array.isArray(aiReport.weaknesses) ? aiReport.weaknesses : [],
          improvements: Array.isArray(aiReport.improvements) ? aiReport.improvements : [],
          suggestedTopics: Array.isArray(aiReport.suggestedTopics) ? aiReport.suggestedTopics : [],
          questionWiseEvaluation: Array.isArray(aiReport.questionWiseEvaluation)
            ? aiReport.questionWiseEvaluation.map((item, i) => ({
                question: item.question || qaPairs[i]?.question || '',
                studentAnswer: item.studentAnswer || qaPairs[i]?.studentAnswer || '',
                score: Math.min(10, Math.max(0, Number(item.score) || 0)),
                feedback: item.feedback || '',
                expectedKeyPoints: Array.isArray(item.expectedKeyPoints) ? item.expectedKeyPoints : [],
              }))
            : [],
          monitoringSummary,
        };
      }
    } catch (err) {
      console.warn('Evaluation LLM fallback triggered:', err.message);
    }
  }

  return deterministicEvaluation(interview, qaPairs, monitoringSummary);
};
