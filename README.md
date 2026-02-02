# SMART.LISTINGS

A simple marketplace app for buying and selling locally.

## Features

- Browse listings for free
- Post items with images
- WhatsApp integration
- Location-based filtering
- Simple name-only registration

## Setup

1. Create a Supabase account and project
2. Run the SQL setup in Supabase SQL Editor
3. Update `supabase.js` with your credentials
4. Deploy to GitHub Pages, Vercel, or Netlify

## SQL Setup (Supabase)

```sql
-- Create listings table
CREATE TABLE listings (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  price INTEGER NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  images TEXT[],
  hearts INTEGER DEFAULT 0,
  phone TEXT NOT NULL,
  seller TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Allow public read access"
  ON listings FOR SELECT USING (true);

-- Allow public insert access
CREATE POLICY "Allow public insert access"
  ON listings FOR INSERT WITH CHECK (true);

-- Create storage bucket for images
INSERT INTO storage.buckets (id, name, public)
VALUES ('listing-images', 'listing-images', true);

-- Allow public uploads
CREATE POLICY "Allow public uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'listing-images');
```
