-- Dreadcast v4.17.2 (2026-11-30): balance patch of weapons, kits and clothes,
-- catalogue fixes and new items.
--
-- Replayable: plain UPDATEs, effects upserted, new rows ON CONFLICT. The
-- production database does not replay seeds: run this file once there, in a
-- transaction, after a backup.
--
-- When the patch note's "before" value differs from the catalogue, the
-- patch's "after" value wins.

-- ---------------------------------------------------------------------------
-- Items: tech, damage, heal, type, reach, name
-- ---------------------------------------------------------------------------

UPDATE item AS i SET tech = v.tech, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
  ('525', 280),  -- Epée quantique
  ('537', 180),  -- Hallebarde
  ('531', 180),  -- Koup Koup
  ('527', 180),  -- Tranchoir à fusion
  ('524', 180),  -- Epée énergétique
  ('503', 240),  -- Poing américain
  ('591', 240),  -- Dardepoing
  ('501', 360),  -- Dague énergétique
  ('584', 460),  -- Arc à poulie
  ('555', 460),  -- Fusil Lincoln
  ('558', 180),  -- Haka 47
  ('563', 260),  -- Revolver calibre .40
  ('553', 260),  -- Double revolver calibre .32
  ('574', 360),  -- Pulseur
  ('515', 60),   -- Gantelet AXXXN (aligned on its variants)
  ('597', 60),   -- Épée A317N (aligned on its variants)
  ('6', 350),    -- Casque Anti-Emeute
  ('43', 350),   -- Casque de Dreadball
  ('103', 350),  -- Armure tactique SI
  ('191', 350),  -- Armure tactique SR
  ('102', 350),  -- Armure de dreadball
  ('205', 350),  -- Exo-Jambières
  ('216', 320),  -- Minishort
  ('407', 320),  -- Cibleur
  ('445', 400)   -- Holster
) AS v(id, tech)
WHERE i.id = v.id;

UPDATE item AS i
SET min_damage = v.min_damage, max_damage = v.max_damage,
    updated_at = CURRENT_TIMESTAMP
FROM (VALUES
  ('538', 55, 87),  -- Masse énergétique
  ('537', 46, 84),  -- Hallebarde
  ('507', 40, 68),  -- Gants à piques
  ('532', 25, 35),  -- Bouclier
  ('590', 18, 34),  -- Vibrolame
  ('501', 20, 32),  -- Dague énergétique
  ('578', 42, 54),  -- Fusil Sniper Laser
  ('584', 22, 52),  -- Arc à poulie
  ('603', 22, 50),  -- Arc électrique
  ('582', 22, 50),  -- Arc à positron
  ('554', 9, 35),   -- FI2615
  ('558', 11, 25),  -- Haka 47
  ('575', 22, 30),  -- V42J4
  ('556', 22, 40),  -- Fusil T31
  ('580', 10, 58),  -- Lance-flammes
  ('572', 26, 44),  -- Fusil plasma
  ('564', 4, 16),   -- Sulfateuse
  ('568', 4, 16),   -- Fusil A 332
  ('576', 8, 16),   -- Runner
  ('569', 8, 16),   -- Azmat
  ('566', 8, 16),   -- Gun A 317
  ('602', 8, 16),   -- Gun A370
  ('553', 12, 16),  -- Double revolver calibre .32
  ('574', 18, 28)   -- Pulseur
) AS v(id, min_damage, max_damage)
WHERE i.id = v.id;

-- Cobra F-750: heal 50-150 -> 25-75, a two-handed shooting weapon.
UPDATE item
SET min_heal = 25, max_heal = 75, type = '2handsShot'::item_type,
    updated_at = CURRENT_TIMESTAMP
WHERE id = '606';

-- Vibrolame is a melee weapon.
UPDATE item SET type = '1handMelee'::item_type, updated_at = CURRENT_TIMESTAMP
WHERE id = '590';

-- Double revolver calibre .32: reach 2 -> 4.
UPDATE item SET reach = 4, updated_at = CURRENT_TIMESTAMP WHERE id = '553';

UPDATE item SET name = 'Bottes à piques', updated_at = CURRENT_TIMESTAMP
WHERE id = '311';
UPDATE item SET name = 'Capuche d''invisibilité', updated_at = CURRENT_TIMESTAMP
WHERE id = '25';

-- ---------------------------------------------------------------------------
-- Item effects (set) and effects that drop to 0 (removed)
-- ---------------------------------------------------------------------------

INSERT INTO item_effect (item_id, property, value) VALUES
  -- Chaîne cloutée / Fouet
  ('601', 'stealth'::stat_property, 4),
  ('601', 'agility'::stat_property, 2),
  ('536', 'stealth'::stat_property, 4),
  ('536', 'agility'::stat_property, 2),
  -- Fusil Sniper Laser
  ('578', 'perception'::stat_property, 10),
  -- Arc à poulie
  ('584', 'agility'::stat_property, 4),
  -- Arc de contrôle / RedBow
  ('583', 'agility'::stat_property, 10),
  ('604', 'agility'::stat_property, 10),
  -- Arc électrique / Arc à positron
  ('603', 'perception'::stat_property, 10),
  ('582', 'perception'::stat_property, 10),
  -- Fusil laser / Fusil A 317 T
  ('571', 'perception'::stat_property, 10),
  ('567', 'perception'::stat_property, 10),
  -- V42J4
  ('575', 'agility'::stat_property, 5),
  ('575', 'perception'::stat_property, 5),
  -- Casque M21
  ('11', 'robustness'::stat_property, 8),
  ('11', 'perception'::stat_property, 6),
  ('11', 'agility'::stat_property, -2),
  ('11', 'stealth'::stat_property, -6),
  -- Casque Anti-Emeute / Casque de Dreadball
  ('6', 'strength'::stat_property, 4),
  ('6', 'robustness'::stat_property, 8),
  ('6', 'stealth'::stat_property, -6),
  ('43', 'strength'::stat_property, 4),
  ('43', 'robustness'::stat_property, 8),
  ('43', 'stealth'::stat_property, -6),
  -- Masques de la Peste / Exogène / Chauve-souris / NO
  ('20', 'stamina'::stat_property, 6),
  ('20', 'stealth'::stat_property, -6),
  ('52', 'stamina'::stat_property, 6),
  ('52', 'stealth'::stat_property, -6),
  ('54', 'stamina'::stat_property, 6),
  ('54', 'stealth'::stat_property, -6),
  ('53', 'stamina'::stat_property, 6),
  ('53', 'stealth'::stat_property, -6),
  -- Respirateur
  ('35', 'health'::stat_property, 8),
  ('35', 'robustness'::stat_property, 3),
  -- Casque intégral / Casque réglable
  ('10', 'computing'::stat_property, 20),
  ('8', 'engineering'::stat_property, 18),
  -- Veste Médicale (H/F) / Armure AXXXO
  ('133', 'medicine'::stat_property, 15),
  ('184', 'medicine'::stat_property, 15),
  ('147', 'medicine'::stat_property, 15),
  -- Blouse Blanche
  ('134', 'medicine'::stat_property, 15),
  ('134', 'stealth'::stat_property, -12),
  -- Armures tactiques SI / SR / Armure de dreadball
  ('103', 'stealth'::stat_property, -8),
  ('191', 'stealth'::stat_property, -8),
  ('102', 'stealth'::stat_property, -8),
  -- Armure ancienne
  ('100', 'robustness'::stat_property, 12),
  ('100', 'agility'::stat_property, -3),
  ('100', 'stealth'::stat_property, -6),
  -- Kevlar / Robe carbone
  ('106', 'agility'::stat_property, 3),
  ('106', 'stealth'::stat_property, -6),
  ('122', 'agility'::stat_property, 3),
  ('122', 'stealth'::stat_property, -6),
  -- Vestes en cuir / Cuir Rouge / Gros cuir
  ('115', 'robustness'::stat_property, 6),
  ('115', 'agility'::stat_property, 3),
  ('115', 'stealth'::stat_property, -5),
  ('162', 'robustness'::stat_property, 6),
  ('162', 'agility'::stat_property, 3),
  ('162', 'stealth'::stat_property, -5),
  ('193', 'robustness'::stat_property, 6),
  ('193', 'agility'::stat_property, 3),
  ('193', 'stealth'::stat_property, -5),
  ('164', 'robustness'::stat_property, 6),
  ('164', 'agility'::stat_property, 3),
  ('164', 'stealth'::stat_property, -5),
  -- Costume / Tailleur / Costume Buss / Tailleur Bijela
  ('113', 'computing'::stat_property, 20),
  ('161', 'computing'::stat_property, 20),
  ('120', 'computing'::stat_property, 20),
  ('116', 'computing'::stat_property, 20),
  -- Exo-Jambières
  ('205', 'robustness'::stat_property, 9),
  ('205', 'strength'::stat_property, 6),
  ('205', 'agility'::stat_property, 3),
  ('205', 'stealth'::stat_property, -8),
  -- Jambières Techno
  ('210', 'robustness'::stat_property, 8),
  ('210', 'stealth'::stat_property, -6),
  -- Short Sport / Boxe / Boxe Gold
  ('253', 'strength'::stat_property, 6),
  ('253', 'agility'::stat_property, 6),
  ('253', 'stealth'::stat_property, -6),
  ('226', 'strength'::stat_property, 6),
  ('226', 'agility'::stat_property, 6),
  ('226', 'stealth'::stat_property, -6),
  ('252', 'strength'::stat_property, 6),
  ('252', 'agility'::stat_property, 6),
  ('252', 'stealth'::stat_property, -6),
  -- Pantalon Cosmopolitain
  ('219', 'robustness'::stat_property, 5),
  ('219', 'agility'::stat_property, 6),
  -- Jean Lev / Jean Lev Black / Jean Lev2
  ('211', 'robustness'::stat_property, 7),
  ('211', 'strength'::stat_property, 2),
  ('243', 'robustness'::stat_property, 7),
  ('243', 'strength'::stat_property, 2),
  ('242', 'robustness'::stat_property, 7),
  ('242', 'strength'::stat_property, 2),
  -- Bottes à piques / Escarpins Bijela
  ('311', 'strength'::stat_property, 7),
  ('311', 'agility'::stat_property, 2),
  ('311', 'stealth'::stat_property, -8),
  ('309', 'strength'::stat_property, 7),
  ('309', 'agility'::stat_property, 2),
  ('309', 'stealth'::stat_property, -8),
  -- Baskets Arika / Globe / Poumo / Reezo
  ('301', 'agility'::stat_property, 6),
  ('301', 'stamina'::stat_property, 5),
  ('301', 'stealth'::stat_property, -6),
  ('322', 'agility'::stat_property, 6),
  ('322', 'stamina'::stat_property, 5),
  ('322', 'stealth'::stat_property, -6),
  ('323', 'agility'::stat_property, 6),
  ('323', 'stamina'::stat_property, 5),
  ('323', 'stealth'::stat_property, -6),
  ('324', 'agility'::stat_property, 6),
  ('324', 'stamina'::stat_property, 5),
  ('324', 'stealth'::stat_property, -6),
  -- Cibleur (INF +10 / ING +10 kept: not in the patch note)
  ('407', 'perception'::stat_property, 12),
  ('407', 'agility'::stat_property, 3),
  ('407', 'stealth'::stat_property, -5),
  -- Epaulettes
  ('412', 'strength'::stat_property, 4),
  ('412', 'agility'::stat_property, -3),
  ('412', 'stealth'::stat_property, -6),
  -- Parapactum
  ('423', 'robustness'::stat_property, 10),
  ('423', 'perception'::stat_property, 4),
  ('423', 'agility'::stat_property, -2),
  ('423', 'stealth'::stat_property, -6),
  -- Chaîne / Collier en cuir
  ('406', 'strength'::stat_property, 4),
  ('406', 'health'::stat_property, 6),
  ('406', 'robustness'::stat_property, 8),
  ('406', 'stealth'::stat_property, -5),
  ('408', 'strength'::stat_property, 4),
  ('408', 'health'::stat_property, 6),
  ('408', 'robustness'::stat_property, 8),
  ('408', 'stealth'::stat_property, -5),
  -- Lunettes de soleil / rétro
  ('417', 'stealth'::stat_property, 8),
  ('417', 'perception'::stat_property, 2),
  ('449', 'stealth'::stat_property, 8),
  ('449', 'perception'::stat_property, 2),
  -- Lunettes Cyber / 2.0
  ('415', 'computing'::stat_property, 26),
  ('416', 'computing'::stat_property, 26),
  -- Follow-up fixes of v4.17.2
  -- Armure ø-MED-001 / Armure ø-ING-001
  ('107', 'medicine'::stat_property, 25),
  ('108', 'engineering'::stat_property, 17),
  -- Collier Cyber / Collier tech' (aligned on the kitted Boite à outils)
  ('446', 'engineering'::stat_property, 8),
  ('409', 'engineering'::stat_property, 8)
ON CONFLICT (item_id, property) DO UPDATE SET value = EXCLUDED.value;

DELETE FROM item_effect
WHERE (item_id, property) IN (
  ('20', 'agility'::stat_property),   -- Masque de la Peste
  ('52', 'agility'::stat_property),   -- Masque Exogène
  ('54', 'agility'::stat_property),   -- Masque Chauve-souris
  ('53', 'agility'::stat_property),   -- Masque NO
  ('134', 'stamina'::stat_property),  -- Blouse Blanche
  ('406', 'agility'::stat_property),  -- Chaîne
  ('408', 'agility'::stat_property)   -- Collier en cuir
);

-- ---------------------------------------------------------------------------
-- Duplicate: "Veste en cuir rouge" (163) is "Cuir Rouge" (193)
-- ---------------------------------------------------------------------------

UPDATE build
SET snapshot = replace(snapshot::text, '"id": "163"', '"id": "193"')::jsonb
WHERE snapshot::text LIKE '%"id": "163"%';
UPDATE community_build_content
SET snapshot = replace(snapshot::text, '"id": "163"', '"id": "193"')::jsonb,
    item_ids = array_replace(item_ids, '163', '193')
WHERE '163' = ANY(item_ids) OR snapshot::text LIKE '%"id": "163"%';
DELETE FROM item WHERE id = '163';

-- ---------------------------------------------------------------------------
-- New items
-- ---------------------------------------------------------------------------

INSERT INTO item (id, name, image, tech, integrity, type, min_damage, max_damage, damage_bonus, hands, reach, hits_per_round, min_heal, max_heal) VALUES
  ('607', 'Fariglandyl', '/assets/items/Fariglandyl.webp', 0, 10, '2handsMelee'::item_type, NULL, NULL, NULL, 2, 0, 1, 95, 145),
  ('608', 'Viper F-142', '/assets/items/Viper_F-142.webp', 100, 30, '1handShot'::item_type, NULL, NULL, NULL, 1, 4, 1, 20, 40),
  ('609', 'Tanto ATZ-386N', '/assets/items/Tanto_ATZ-386N.webp', 360, 300, '1handMelee'::item_type, 20, 32, NULL, 1, 0, 1, NULL, NULL),
  -- Tech unknown for now.
  ('610', 'Hache énergétique', '/assets/items/Hache_energetique.webp', 0, 240, '2handsMelee'::item_type, 53, 83, NULL, 2, 0, 1, NULL, NULL),
  ('333', 'Chaussures de cérémonie impériales', '/assets/items/Chaussures_ceremonie_imperiales.webp', 320, 80, 'feet'::item_type, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('334', 'Chaussures de cérémonie fédérées', '/assets/items/Chaussures_ceremonie_federees.webp', 320, 80, 'feet'::item_type, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('259', 'Pantalon ceinturé', '/assets/items/Pantalon_ceinture.webp', 330, 90, 'legs'::item_type, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_prerequisite (item_id, property, value) VALUES
  ('608', 'medicine'::stat_property, 150)
ON CONFLICT (item_id, property) DO NOTHING;

INSERT INTO item_effect (item_id, property, value) VALUES
  ('609', 'agility'::stat_property, 10),
  ('610', 'strength'::stat_property, 10),
  ('333', 'agility'::stat_property, 6),
  ('333', 'stealth'::stat_property, -6),
  ('333', 'stamina'::stat_property, 5),
  ('333', 'speed'::stat_property, 1),
  ('334', 'agility'::stat_property, 6),
  ('334', 'stealth'::stat_property, -6),
  ('334', 'stamina'::stat_property, 5),
  ('334', 'speed'::stat_property, 1),
  ('259', 'agility'::stat_property, 6),
  ('259', 'robustness'::stat_property, 5)
ON CONFLICT (item_id, property) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Kits: tech and damage bonus
-- ---------------------------------------------------------------------------

UPDATE kit SET tech = 100, updated_at = CURRENT_TIMESTAMP WHERE id = '520';  -- Bullpup
UPDATE kit SET tech = 120, updated_at = CURRENT_TIMESTAMP WHERE id = '508';  -- Allégé

UPDATE kit AS k SET damage_bonus = v.damage_bonus, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
  ('525', 0),   -- Léger (tir 1M)
  ('523', 2),   -- Elfique (tir 1M)
  ('522', 5),   -- De facture impériale (tir 1M)
  ('532', 2),   -- Avec correcteur de visée
  ('502', 2),   -- De facture naine
  ('501', 3),   -- De facture impériale (CàC 1M)
  ('508', -1),  -- Allégé
  ('514', 3)    -- Orc (CàC 2M)
) AS v(id, damage_bonus)
WHERE k.id = v.id;

-- ---------------------------------------------------------------------------
-- Kit effects (set) and effects that drop to 0 (removed)
-- ---------------------------------------------------------------------------

INSERT INTO kit_effect (kit_id, property, value) VALUES
  -- Avec pointeur laser
  ('519', 'perception'::stat_property, 10),
  ('519', 'agility'::stat_property, 2),
  -- Léger (tir 1M)
  ('525', 'agility'::stat_property, 8),
  ('525', 'perception'::stat_property, 3),
  -- Elfique (tir 1M)
  ('523', 'perception'::stat_property, 10),
  ('523', 'agility'::stat_property, 6),
  -- Interfacé
  ('524', 'perception'::stat_property, 8),
  -- À lunette
  ('529', 'perception'::stat_property, 12),
  ('529', 'agility'::stat_property, 5),
  -- Avec correcteur de visée
  ('532', 'perception'::stat_property, 6),
  -- Équilibré
  ('504', 'agility'::stat_property, 8),
  -- De facture naine
  ('502', 'strength'::stat_property, 9),
  ('502', 'agility'::stat_property, 8),
  -- De facture impériale (CàC 1M)
  ('501', 'agility'::stat_property, 10),
  -- Allégé
  ('508', 'agility'::stat_property, 16),
  -- Orc (CàC 2M)
  ('514', 'strength'::stat_property, 15),
  ('514', 'agility'::stat_property, -4),
  -- Rétropropulsé
  ('515', 'agility'::stat_property, 8),
  -- Concepteur (tête / jambes / buste / pieds / secondaire)
  ('205', 'engineering'::stat_property, 14),
  ('304', 'engineering'::stat_property, 14),
  ('7', 'engineering'::stat_property, 14),
  ('106', 'engineering'::stat_property, 13),
  ('431', 'engineering'::stat_property, 13)
ON CONFLICT (kit_id, property) DO UPDATE SET value = EXCLUDED.value;

DELETE FROM kit_effect
WHERE kit_id = '537' AND property = 'agility'::stat_property;  -- En titane

-- ---------------------------------------------------------------------------
-- New kits: De la Fédération, mirrors of the imperial ones (to be confirmed)
-- ---------------------------------------------------------------------------

INSERT INTO kit (id, name, tech, type, damage_bonus) VALUES
  ('540', 'De la Fédération', 320, '1handShot'::item_type, 5),
  ('541', 'De la Fédération', 320, '1handMelee'::item_type, 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO kit_effect (kit_id, property, value) VALUES
  ('540', 'agility'::stat_property, 10),
  ('540', 'perception'::stat_property, -2),
  ('541', 'strength'::stat_property, -4),
  ('541', 'agility'::stat_property, 10)
ON CONFLICT (kit_id, property) DO NOTHING;
