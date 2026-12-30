-- Shorter category names and a new order. A name changed by staff is left alone.
UPDATE "category" SET "name" = 'Graphics Cards', "position" = 1 WHERE "slug" = 'graphics-cards' AND "name" = 'Graphics cards';
UPDATE "category" SET "name" = 'Processors', "position" = 2 WHERE "slug" = 'gaming-processors' AND "name" = 'Gaming processors';
UPDATE "category" SET "name" = 'Motherboards', "position" = 3 WHERE "slug" = 'gaming-motherboards' AND "name" = 'Gaming motherboards';
UPDATE "category" SET "name" = 'RAM', "position" = 4 WHERE "slug" = 'gaming-ram' AND "name" = 'Gaming RAM';
UPDATE "category" SET "name" = 'Keyboards', "position" = 5 WHERE "slug" = 'gaming-keyboards' AND "name" = 'Gaming keyboards';
UPDATE "category" SET "name" = 'Mice', "position" = 6 WHERE "slug" = 'gaming-mice' AND "name" = 'Gaming mice';

-- The sample graphics card had a made-up earlier price.
UPDATE "variant" SET "compareAtPrice" = NULL WHERE "sku" = 'DEMO-GPU-STD';
