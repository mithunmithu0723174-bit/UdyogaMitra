-- =============================================================================
-- UdyogaMitra - Seed Data (Categories, Core Skills, Platform Announcements)
-- Safe idempotent seed for initial production taxonomy and settings
-- =============================================================================

INSERT INTO public.job_categories (slug, name_en, name_kn, name_hi, icon_name, description, sort_order) VALUES
  ('construction', 'Construction', 'ಕಟ್ಟಡ ನಿರ್ಮಾಣ', 'निर्माण कार्य', 'HardHat', 'Building construction, site helper, civil works', 1),
  ('masonry', 'Masonry', 'ಕಲ್ಲು-ಇಟ್ಟಿಗೆ ಕೆಲಸ', 'राजमिस्त्री', 'Hammer', 'Brickwork, plastering, concrete & tiling', 2),
  ('painting', 'Painting', 'ಬಣ್ಣ ಬಳಿಯುವಿಕೆ', 'पेंटिंग', 'Paintbrush', 'Interior, exterior, waterproofing & polish', 3),
  ('plumbing', 'Plumbing', 'ನಳ ಕೆಲಸ', 'प्लंबिंग', 'Wrench', 'Pipe fitting, drainage, sanitary repairs', 4),
  ('electrical-work', 'Electrical Work', 'ವಿದ್ಯುತ್ ಕೆಲಸ', 'बिजली का काम', 'Zap', 'Wiring, switchboard, inverter & motor repair', 5),
  ('agriculture', 'Agriculture', 'ಕೃಷಿ ಕೆಲಸ', 'कृषि कार्य', 'Sprout', 'Harvesting, sowing, irrigation & nursery', 6),
  ('cleaning', 'Cleaning', 'ಸ್ವಚ್ಛತೆ ಕೆಲಸ', 'सफाई कार्य', 'Sparkles', 'Commercial, residential & deep cleaning', 7),
  ('driving', 'Driving', 'ವಾಹನ ಚಾಲನೆ', 'ड्राइविंग', 'Car', 'LMV, commercial van, tractor & auto drivers', 8),
  ('delivery', 'Delivery', 'ಡೆಲಿವರಿ', 'डिलीवरी', 'PackageCheck', 'Local parcel, grocery & warehouse dispatch', 9),
  ('security', 'Security', 'ಭದ್ರತಾ ಸಿಬ್ಬಂದಿ', 'सुरक्षा गार्ड', 'ShieldCheck', 'Watchman, night guard & gate security', 10),
  ('housekeeping', 'Housekeeping', 'ಮನೆಗೆಲಸ', 'हाउसकीपिंग', 'Home', 'Domestic help, office pantry & caretaking', 11),
  ('gardening', 'Gardening', 'ತೋಟಗಾರಿಕೆ', 'बागवानी', 'Trees', 'Lawn care, landscaping & plantation work', 12),
  ('factory-work', 'Factory Work', 'ಕಾರ್ಖಾನೆ ಕೆಲಸ', 'फैक्ट्री कार्य', 'Factory', 'Assembly line, packing & machine helper', 13),
  ('restaurant-work', 'Restaurant Work', 'ಹೋಟೆಲ್ ಕೆಲಸ', 'रेस्तरां कार्य', 'UtensilsCrossed', 'Kitchen helper, steward, dishwashing & cook', 14),
  ('loading-unloading', 'Loading & Unloading', 'ಲೋಡಿಂಗ್ ಮತ್ತು ಅನ್‌ಲೋಡಿಂಗ್', 'लोडिंग व अनलोडिंग', 'Truck', 'Godown, mandi & transport cargo handling', 15),
  ('carpenter', 'Carpenter', 'ಬಡಗಿ ಕೆಲಸ', 'बढ़ई', 'Ruler', 'Woodwork, shuttering, doors & furniture', 16),
  ('welding', 'Welding', 'ವೆಲ್ಡಿಂಗ್', 'वेल्डिंग', 'Flame', 'Arc/gas welding, gates, grills & fabrication', 17),
  ('mechanic', 'Mechanic', 'ಮೆಕ್ಯಾನಿಕ್', 'मैकेनिक', 'Cog', 'Two-wheeler, four-wheeler & diesel repair', 18),
  ('general-labour', 'General Labour', 'ಸಾಮಾನ್ಯ ಕೂಲಿ ಕೆಲಸ', 'सामान्य मजदूरी', 'Users', 'Event setup, shifting & daily site assistance', 19),
  ('other-skilled-unskilled', 'Other Skilled & Unskilled Jobs', 'ಇತರೆ ಕೌಶಲ್ಯ ಮತ್ತು ಕೂಲಿ ಕೆಲಸಗಳು', 'अन्य कुशल व अकुशल कार्य', 'Layers', 'Tailoring, AC helper, CCTV & local trades', 20)
ON CONFLICT (slug) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_kn = EXCLUDED.name_kn,
  name_hi = EXCLUDED.name_hi,
  icon_name = EXCLUDED.icon_name,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.skills (slug, name_en, name_kn, name_hi, category_id)
SELECT s.slug, s.name_en, s.name_kn, s.name_hi, jc.id
FROM (VALUES
  ('brick-masonry', 'Brick Masonry', 'ಇಟ್ಟಿಗೆ ಕಟ್ಟುವಿಕೆ', 'ईंट चिनाई', 'masonry'),
  ('plastering', 'Plastering', 'ಪ್ಲಾಸ್ಟರಿಂಗ್', 'प्लास्टरिंग', 'masonry'),
  ('tile-fixing', 'Tile Fixing', 'ಟೈಲ್ಸ್ ಅಳವಡಿಕೆ', 'टाइल लगाना', 'masonry'),
  ('wall-painting', 'Wall Painting', 'ಗೋಡೆ ಬಣ್ಣ', 'दीवार पेंटिंग', 'painting'),
  ('waterproofing', 'Waterproofing', 'ವಾಟರ್‌ಪ್ರೂಫಿಂಗ್', 'वाटरप्रूफिंग', 'painting'),
  ('house-wiring', 'House Wiring', 'ಮನೆ ವೈರಿಂಗ್', 'हाउस वायरिंग', 'electrical-work'),
  ('pipe-fitting', 'Pipe Fitting', 'ಪೈಪ್ ಫಿಟ್ಟಿಂಗ್', 'पाइप फिटिंग', 'plumbing'),
  ('scaffolding', 'Scaffolding & Centering', 'ಸೆಂಟರಿಂಗ್ ಕೆಲಸ', 'सेंटरिंग कार्य', 'construction'),
  ('concrete-mixing', 'Concrete Mixing', 'ಕಾಂಕ್ರೀಟ್ ಮಿಶ್ರಣ', 'कंक्रीट मिश्रण', 'construction'),
  ('arc-welding', 'Arc Welding', 'ಆರ್ಕ್ ವೆಲ್ಡಿಂಗ್', 'आर्क वेल्डिंग', 'welding'),
  ('wood-shuttering', 'Wood Shuttering', 'ಮರದ ಶಟರಿಂಗ್', 'लकड़ी शटरिंग', 'carpenter'),
  ('furniture-making', 'Furniture Repair', 'ಪೀಠೋಪಕರಣ ದುರಸ್ತಿ', 'फर्नीचर मरम्मत', 'carpenter'),
  ('heavy-loading', 'Heavy Goods Loading', 'ಭಾರದ ಸಾಮಾನು ಲೋಡಿಂಗ್', 'भारी सामान लोडिंग', 'loading-unloading'),
  ('tractor-operation', 'Tractor & Farm Tools', 'ಟ್ರ್ಯಾಕ್ಟರ್ ಚಾಲನೆ', 'ट्रैक्टर चलाना', 'agriculture'),
  ('harvesting', 'Crop Harvesting', 'ಬೆಳೆ ಕೊಯ್ಲು', 'फसल कटाई', 'agriculture'),
  ('lmv-driving', 'Light Vehicle Driving', 'ಲಘು ವಾಹನ ಚಾಲನೆ', 'हल्का वाहन चलाना', 'driving'),
  ('two-wheeler-delivery', 'Two-Wheeler Delivery', 'ಬೈಕ್ ಡೆಲಿವರಿ', 'बाइक डिलीवरी', 'delivery'),
  ('kitchen-prep', 'Kitchen Helper', 'ಅಡುಗೆ ಸಹಾಯಕ', 'रसोई सहायक', 'restaurant-work'),
  ('warehouse-packing', 'Warehouse Packing', 'ಗೋದಾಮು ಪ್ಯಾಕಿಂಗ್', 'गोदाम पैकिंग', 'factory-work'),
  ('deep-cleaning', 'Deep Cleaning', 'ಆಳವಾದ ಸ್ವಚ್ಛತೆ', 'गहन सफाई', 'cleaning'),
  ('gate-security', 'Gate & Night Security', 'ಗೇಟ್ ಭದ್ರತೆ', 'गेट सुरक्षा', 'security'),
  ('two-wheeler-repair', 'Two-Wheeler Mechanic', 'ಬೈಕ್ ಮೆಕ್ಯಾನಿಕ್', 'बाइक मैकेनिक', 'mechanic'),
  ('gardening-pruning', 'Garden Maintenance', 'ತೋಟ ನಿರ್ವಹಣೆ', 'बगीचा रखरखाव', 'gardening'),
  ('housekeeping-care', 'Office & Home Housekeeping', 'ಮನೆ/ಕಚೇರಿ ನಿರ್ವಹಣೆ', 'हाउसकीपिंग', 'housekeeping')
) AS s(slug, name_en, name_kn, name_hi, cat_slug)
JOIN public.job_categories jc ON jc.slug = s.cat_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.platform_settings (key, value, description) VALUES
  (
    'announcement_banner',
    '{"enabled": true, "title": "Welcome to UdyogaMitra", "message": "Zero commission for daily-wage workers. Verify employer badges before accepting long-term site contracts.", "level": "info"}'::jsonb,
    'Global platform announcement displayed on dashboards'
  ),
  (
    'wage_benchmarks_inr',
    '{"construction": 700, "masonry": 950, "painting": 850, "plumbing": 900, "electrical-work": 950, "agriculture": 550, "cleaning": 550, "driving": 850, "delivery": 700, "security": 650, "housekeeping": 550, "gardening": 600, "factory-work": 650, "restaurant-work": 600, "loading-unloading": 750, "carpenter": 950, "welding": 950, "mechanic": 850, "general-labour": 600, "other-skilled-unskilled": 650}'::jsonb,
    'Reference regional daily wage benchmarks in INR for wage comparison hints'
  )
ON CONFLICT (key) DO NOTHING;
