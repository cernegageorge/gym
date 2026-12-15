-- Attribution for imported exercises (scripts/import-wger-exercises.ts)
ALTER TABLE "exercises" ADD COLUMN "source" TEXT;
ALTER TABLE "exercises" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "exercises" ADD COLUMN "license" TEXT;
ALTER TABLE "exercises" ADD COLUMN "licenseAuthor" TEXT;
ALTER TABLE "exercises" ADD COLUMN "imageLicense" TEXT;
ALTER TABLE "exercises" ADD COLUMN "imageAuthor" TEXT;
