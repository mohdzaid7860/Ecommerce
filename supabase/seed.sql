-- ============================================================================
-- DEMO SEED DATA ONLY (Safe to replace or remove via Admin Dashboard)
-- Purpose: Populates 4 categories and 9 studio edition products so you can
-- immediately test browsing, filtering, cart, checkout, and admin workflows.
-- ============================================================================

INSERT INTO public.product_categories (id, name, slug, description, image_url, is_active, display_order)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Archival Prints', 'archival-prints', 'Limited-run giclée and screenprint editions on cotton rag.', 'assets/demo/cat-prints.svg', true, 1),
  ('11111111-1111-4111-8111-111111111102', 'Motion Objects', 'motion-objects', 'Kinetic flipbooks, zoetrope discs, and tactile animation studies.', 'assets/demo/cat-motion.svg', true, 2),
  ('11111111-1111-4111-8111-111111111103', 'Editorial Zines', 'editorial-zines', 'Risograph monographs, process books, and typographic specimens.', 'assets/demo/cat-zines.svg', true, 3),
  ('11111111-1111-4111-8111-111111111104', 'Studio Artifacts', 'studio-artifacts', 'Anodized desk tools and numbered collector editions.', 'assets/demo/cat-objects.svg', true, 4)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  id, category_id, name, slug, sku, short_description, description,
  price_paise, discount_price_paise, stock_quantity, status, is_featured, is_new_arrival,
  dimensions, edition_info
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'DEMO — Kinetic Grid Study No. 01',
    'kinetic-grid-study-01',
    'AS-PRT-001',
    '3-color archival silkscreen print on 310gsm Hahnemühle cotton rag.',
    'DEMO PRODUCT: Hand-pulled three-layer silkscreen derived from our frame-by-frame geometric motion study. Signed and numbered in pencil on the lower margin.',
    340000, 295000, 14, 'published', true, true,
    '50 × 70 cm', 'Numbered edition of 50'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    'DEMO — Persistence of Vision Flipbook Set',
    'persistence-of-vision-flipbook-set',
    'AS-MOT-002',
    'Set of 3 heavy-stock 120-frame tactile animation flipbooks in slipcase.',
    'DEMO PRODUCT: Three looping motion essays printed on ultra-smooth 200gsm uncoated stock for crisp thumb-flick cadence. Housed in a blind-debossed archival slipcase.',
    185000, NULL, 22, 'published', true, true,
    '11 × 6.5 cm (3 vols)', 'Open studio edition'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111103',
    'DEMO — Swiss Rhythm & Bezier Monograph',
    'swiss-rhythm-bezier-monograph',
    'AS-ZIN-003',
    '96-page two-tone soy-ink risograph publication exploring typographic motion.',
    'DEMO PRODUCT: Documents 24 experimental title sequences, easing curves, and grid breakdowns printed in fluorescent vermilion and charcoal soy ink.',
    145000, 120000, 18, 'published', true, false,
    '21 × 28 cm · 96 pp', 'First printing of 200'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111101',
    'DEMO — Chromatic Echo Poster Edition',
    'chromatic-echo-poster-edition',
    'AS-PRT-004',
    'Archival pigment giclée exploring optical moiré interference.',
    'DEMO PRODUCT: Museum-grade 12-ink archival print capturing resonant wave interference patterns rendered at 600 DPI.',
    280000, NULL, 9, 'published', true, true,
    '42 × 59.4 cm (A2)', 'Edition of 35'
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111104',
    'DEMO — Anodized Frame-Scale Ruler',
    'anodized-frame-scale-ruler',
    'AS-OBJ-005',
    'CNC-machined matte black aluminum ruler with 24fps & mm markings.',
    'DEMO PRODUCT: Precision laser-etched studio desk instrument combining millimeter scales with 24fps / 30fps timing tick increments.',
    220000, 195000, 11, 'published', false, true,
    '30 × 3.2 cm', 'Batch 02 · 100 pcs'
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111102',
    'DEMO — Strobe Zoetrope Vinyl Disc',
    'strobe-zoetrope-vinyl-disc',
    'AS-MOT-006',
    '12-inch double-sided optical animation turntable slipmat & disc.',
    'DEMO PRODUCT: Place on any 33⅓ RPM turntable and view under a phone camera or strobe light to watch concentric geometric choreography come alive.',
    260000, NULL, 7, 'published', true, false,
    '30 cm diameter', 'Limited run of 75'
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    '11111111-1111-4111-8111-111111111103',
    'DEMO — Type Specimen: Forma Kinetic',
    'type-specimen-forma-kinetic',
    'AS-ZIN-007',
    'Saddle-stitched 48-page display typography & motion poster foldout.',
    'DEMO PRODUCT: Experimental display specimen featuring pull-out A2 poster insert and variable-axis stroke studies.',
    95000, NULL, 30, 'published', false, true,
    '17 × 24 cm', 'Open studio edition'
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    '11111111-1111-4111-8111-111111111104',
    'DEMO — Brass Storyboard Weight Pair',
    'brass-storyboard-weight-pair',
    'AS-OBJ-008',
    'Bead-blasted solid brass paperweights with laser-engraved aspect ratios.',
    'DEMO PRODUCT: Pair of weighted desk blocks machined for holding curled archival prints and storyboard sheets flat during studio review.',
    390000, 350000, 4, 'published', false, false,
    '6 × 6 × 2 cm (pair)', 'Low-stock edition'
  ),
  (
    '22222222-2222-4222-8222-222222222209',
    '11111111-1111-4111-8111-111111111101',
    'DEMO — Nocturne Keyframe Diptych',
    'nocturne-keyframe-diptych',
    'AS-PRT-009',
    'Matched pair of A3 monochrome silver-ink screenprints.',
    'DEMO PRODUCT: Two complementary compositions exploring shadow interpolation and negative-space tension on deep charcoal paper.',
    420000, NULL, 6, 'published', true, false,
    '2 × 29.7 × 42 cm', 'Edition of 25 pairs'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_images (id, product_id, image_url, alt_text, display_order, is_primary)
VALUES
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'assets/demo/prod-01.svg', 'Kinetic Grid Study No. 01 primary view', 0, true),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201', 'assets/demo/prod-01b.svg', 'Kinetic Grid Study No. 01 detail view', 1, false),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222202', 'assets/demo/prod-02.svg', 'Persistence of Vision Flipbook Set', 0, true),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222203', 'assets/demo/prod-03.svg', 'Swiss Rhythm & Bezier Monograph', 0, true),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222204', 'assets/demo/prod-04.svg', 'Chromatic Echo Poster Edition', 0, true),
  ('33333333-3333-4333-8333-333333333306', '22222222-2222-4222-8222-222222222205', 'assets/demo/prod-05.svg', 'Anodized Frame-Scale Ruler', 0, true),
  ('33333333-3333-4333-8333-333333333307', '22222222-2222-4222-8222-222222222206', 'assets/demo/prod-06.svg', 'Strobe Zoetrope Vinyl Disc', 0, true),
  ('33333333-3333-4333-8333-333333333308', '22222222-2222-4222-8222-222222222207', 'assets/demo/prod-07.svg', 'Type Specimen Forma Kinetic', 0, true),
  ('33333333-3333-4333-8333-333333333309', '22222222-2222-4222-8222-222222222208', 'assets/demo/prod-08.svg', 'Brass Storyboard Weight Pair', 0, true),
  ('33333333-3333-4333-8333-333333333310', '22222222-2222-4222-8222-222222222209', 'assets/demo/prod-09.svg', 'Nocturne Keyframe Diptych', 0, true)
ON CONFLICT (id) DO NOTHING;

-- Update store_settings with configurable demo portfolio gallery items
UPDATE public.store_settings
SET portfolio_items = '[
  {"title":"Kinetic Identity — Festival 26","discipline":"Motion Direction","year":"2026","image_url":"assets/demo/prod-01.svg"},
  {"title":"Optical Grid System","discipline":"Print & Exhibition","year":"2026","image_url":"assets/demo/prod-04.svg"},
  {"title":"Frame Cadence Study","discipline":"Experimental Film","year":"2025","image_url":"assets/demo/prod-06.svg"},
  {"title":"Nocturne Title Sequence","discipline":"3D & Typography","year":"2025","image_url":"assets/demo/prod-09.svg"}
]'::jsonb
WHERE id = 1 AND jsonb_array_length(portfolio_items) = 0;
