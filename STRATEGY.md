# Strategy — Paws Up, Halo On, Mug Down

Wordless comedy through contradiction: every signal of innocence (gold halo,
both paws raised in surrender, huge green eyes gazing away, blush, sparkles)
collides with every signal of guilt (tipped red mug, glossy coffee puddle,
wet paw-print trail, coffee stain on one foot, nervous sweat drops, tremble
arcs beside the paws).

Composition: the big grey tabby sits center-left as the clear subject; the
mug and puddle anchor the right; the paw-print trail leads the eye from the
spill back to the suspect. Kitchen props (fish picture, wall clock, potted
plant) set the domestic scene without any text.

Technique: deterministic pixel painting in pure TypeScript — flat shapes
(ellipses, arcs, polygons, thick strokes) layered back to front, encoded as
a 1024x1024 PNG with a hand-written CRC32/zlib encoder. No assets, no
randomness, identical output on every run, far under the 1 MiB cap.
