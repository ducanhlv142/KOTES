-- AlterTable: kiểu trình bày cây gia phả (theo người xem) và tên ghi trên cây (theo từng cây)
ALTER TABLE "User" ADD COLUMN "treeLook" TEXT;
ALTER TABLE "User" ADD COLUMN "treeTitle" TEXT;
ALTER TABLE "Family" ADD COLUMN "treeTitle" TEXT;
