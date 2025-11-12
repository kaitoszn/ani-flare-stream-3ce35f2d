-- Fix anime SELECT policy to allow both authenticated and anonymous users
DROP POLICY IF EXISTS "Anyone can view anime" ON anime;

CREATE POLICY "Anyone can view anime"
ON anime
FOR SELECT
TO public
USING (true);