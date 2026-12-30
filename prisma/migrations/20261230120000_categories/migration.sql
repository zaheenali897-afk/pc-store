CREATE TABLE "category" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "category_slug_key" ON "category"("slug");

-- Starting categories. The owner can change them later in the admin area.
INSERT INTO "category" ("id", "slug", "name", "position") VALUES
    (gen_random_uuid(), 'processors', 'Processors', 1),
    (gen_random_uuid(), 'motherboards', 'Motherboards', 2),
    (gen_random_uuid(), 'memory', 'Memory', 3),
    (gen_random_uuid(), 'graphics-cards', 'Graphics cards', 4),
    (gen_random_uuid(), 'storage', 'Storage', 5),
    (gen_random_uuid(), 'power-supplies', 'Power supplies', 6),
    (gen_random_uuid(), 'cases', 'Cases', 7),
    (gen_random_uuid(), 'cooling', 'Cooling', 8);
