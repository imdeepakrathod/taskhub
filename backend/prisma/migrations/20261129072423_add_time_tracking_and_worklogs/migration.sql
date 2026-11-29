-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "estimated_minutes" INTEGER;

-- CreateTable
CREATE TABLE "worklogs" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "description" VARCHAR(1000),
    "logged_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worklogs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "worklogs_task_id_idx" ON "worklogs"("task_id");

-- CreateIndex
CREATE INDEX "worklogs_user_id_idx" ON "worklogs"("user_id");

-- CreateIndex
CREATE INDEX "worklogs_logged_at_idx" ON "worklogs"("logged_at");

-- AddForeignKey
ALTER TABLE "worklogs" ADD CONSTRAINT "worklogs_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worklogs" ADD CONSTRAINT "worklogs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
