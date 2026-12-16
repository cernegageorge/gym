-- CreateTable
CREATE TABLE "user_foods" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "barcode" TEXT,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "kcal" DOUBLE PRECISION NOT NULL,
    "protein" DOUBLE PRECISION NOT NULL,
    "carbs" DOUBLE PRECISION NOT NULL,
    "fat" DOUBLE PRECISION NOT NULL,
    "sugars" DOUBLE PRECISION,
    "fibre" DOUBLE PRECISION,
    "satFat" DOUBLE PRECISION,
    "salt" DOUBLE PRECISION,
    "servingGrams" DOUBLE PRECISION,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_foods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_foods_userId_idx" ON "user_foods"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_foods_userId_barcode_key" ON "user_foods"("userId", "barcode");

-- AddForeignKey
ALTER TABLE "user_foods" ADD CONSTRAINT "user_foods_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
