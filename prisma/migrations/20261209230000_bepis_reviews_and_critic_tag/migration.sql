-- Tag "Crítico" no lugar da antiga tag "Escritor" (blog removido)
ALTER TABLE "public"."User" DROP COLUMN "isWriter",
ADD COLUMN     "isCritic" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "public"."BepisReview" (
    "id" SERIAL NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "year" INTEGER NOT NULL,
    "criticId" INTEGER NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "hidden" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BepisReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."BepisPick" (
    "id" SERIAL NOT NULL,
    "reviewId" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "gameName" TEXT NOT NULL,
    "comment" TEXT,
    "honorableMentions" TEXT,

    CONSTRAINT "BepisPick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BepisReview_year_idx" ON "public"."BepisReview"("year");

-- CreateIndex
CREATE UNIQUE INDEX "BepisReview_year_criticId_key" ON "public"."BepisReview"("year", "criticId");

-- CreateIndex
CREATE UNIQUE INDEX "BepisPick_reviewId_category_key" ON "public"."BepisPick"("reviewId", "category");

-- AddForeignKey
ALTER TABLE "public"."BepisReview" ADD CONSTRAINT "BepisReview_criticId_fkey" FOREIGN KEY ("criticId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BepisPick" ADD CONSTRAINT "BepisPick_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "public"."BepisReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
