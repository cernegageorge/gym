import { SiteConfig } from "@/shared/config/site-config";

export const LocalizedMetadata = {
  ro: {
    title: SiteConfig.title,
    description: "Jurnal de antrenament și generator de antrenamente, cu o bază de aproape 900 de exerciții",
    keywords: [
      "fitness",
      "antrenament",
      "exerciții",
      "sală",
      "musculație",
      "antrenament de forță",
      "culturism",
      "aplicație fitness",
      "plan de antrenament",
      "jurnal de antrenament",
    ],
    ogAlt: `${SiteConfig.title} - jurnalul tău de antrenament`,
    applicationName: SiteConfig.title,
    category: "fitness",
    classification: "Fitness și sănătate",
  },
  en: {
    title: SiteConfig.title,
    description: "Modern fitness coaching platform with comprehensive exercise database",
    keywords: [
      "fitness",
      "workout",
      "exercise",
      "training",
      "muscle building",
      "strength training",
      "bodybuilding",
      "fitness app",
      "workout planner",
      "exercise database",
    ],
    ogAlt: `${SiteConfig.title} - Modern fitness platform`,
    applicationName: SiteConfig.title,
    category: "fitness",
    classification: "Fitness & Health",
  },
  fr: {
    title: SiteConfig.title,
    description: "Plateforme de coaching fitness moderne avec base de données d'exercices complète",
    keywords: [
      "fitness",
      "entraînement",
      "exercice",
      "musculation",
      "sport",
      "coaching",
      "programme d'entraînement",
      "application fitness",
      "planificateur d'entraînement",
      "base de données d'exercices",
    ],
    ogAlt: `${SiteConfig.title} - Plateforme de fitness moderne`,
    applicationName: SiteConfig.title,
    category: "fitness",
    classification: "Fitness et Santé",
  },
  es: {
    title: SiteConfig.title,
    description: "Plataforma moderna de entrenamiento fitness con base de datos completa de ejercicios",
    keywords: [
      "fitness",
      "entrenamiento",
      "ejercicio",
      "musculación",
      "deporte",
      "coaching",
      "programa de entrenamiento",
      "aplicación fitness",
      "planificador de entrenamientos",
      "base de datos de ejercicios",
    ],
    ogAlt: `${SiteConfig.title} - Plataforma de fitness moderna`,
    applicationName: SiteConfig.title,
    category: "fitness",
    classification: "Fitness y Salud",
  },
  pt: {
    title: SiteConfig.title,
    description: "Plataforma moderna de coaching fitness com base de dados abrangente de exercícios",
    keywords: [
      "fitness",
      "treino",
      "exercício",
      "musculação",
      "esporte",
      "coaching",
      "programa de treino",
      "aplicativo fitness",
      "planejador de treinos",
      "base de dados de exercícios",
    ],
    ogAlt: `${SiteConfig.title} - Plataforma de fitness moderna`,
    applicationName: SiteConfig.title,
    category: "fitness",
    classification: "Fitness e Saúde",
  },
  ru: {
    title: SiteConfig.title,
    description: "Современная платформа фитнес-коучинга с comprehensive базой данных упражнений",
    keywords: [
      "фитнес",
      "тренировка",
      "упражнение",
      "бодибилдинг",
      "спорт",
      "коучинг",
      "программа тренировок",
      "фитнес приложение",
      "планировщик тренировок",
      "база данных упражнений",
    ],
    ogAlt: `${SiteConfig.title} - Современная фитнес платформа`,
    applicationName: SiteConfig.title,
    category: "фитнес",
    classification: "Фитнес и Здоровье",
  },
  "zh-CN": {
    title: SiteConfig.title,
    description: "现代健身教练平台，拥有全面的运动数据库",
    keywords: ["健身", "锻炼", "运动", "训练", "肌肉训练", "力量训练", "健美", "健身应用", "锻炼计划", "运动数据库"],
    ogAlt: `${SiteConfig.title} - 现代健身平台`,
    applicationName: SiteConfig.title,
    category: "健身",
    classification: "健身与健康",
  },
} as const;

export type SupportedLocale = keyof typeof LocalizedMetadata;

export function getLocalizedMetadata(locale: string) {
  if (locale in LocalizedMetadata) {
    return LocalizedMetadata[locale as SupportedLocale];
  }

  return LocalizedMetadata.ro;
}

const OG_LOCALES: Record<string, string> = {
  ro: "ro_RO",
  en: "en_US",
  fr: "fr_FR",
  es: "es_ES",
  pt: "pt_PT",
  ru: "ru_RU",
  "zh-CN": "zh_CN",
};

/** Open Graph locale code ("ro" → "ro_RO"). */
export function ogLocaleOf(locale: string): string {
  return OG_LOCALES[locale] ?? OG_LOCALES.ro;
}
