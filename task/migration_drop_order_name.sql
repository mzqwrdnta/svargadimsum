-- Migration: Hapus kolom order_name dari menu_items
-- Nama pesanan kini selalu memakai kolom `name`.
-- Run this in Supabase SQL Editor

ALTER TABLE menu_items DROP COLUMN IF EXISTS order_name;