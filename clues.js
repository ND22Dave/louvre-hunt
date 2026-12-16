// One-based positions are permanent inventory IDs.
/** @type {[string,string,string[][]][]} */
export const sections = [
 ['Egyptian Antiquities','Sully',[
 ['Which lion with a royal human face guards the crypt?','Great Sphinx of Tanis','Look at the paws. Several kings inscribed their names on this same sphinx, each claiming a piece of its history.','Guardians Pharaohs'],
 ['Who sits cross-legged with a roll of papyrus, waiting for a word?','The Seated Scribe','Rock crystal gives those eyes their startling glint. His writing hand once held a reed brush.','Portraits AncientTech']]],
 ['Near Eastern Antiquities','Richelieu',[
 ['Which dark pillar has a king standing before a seated god above rows of tiny marks?','Code of Hammurabi','The marks are wedge-shaped cuneiform. The monument travelled from Babylonia to Susa as war booty.','AncientTech Kings GrandHeist'],
 ['Can you catch a winged bull with five legs in the court of Khorsabad?','Winged human-headed bull','From the front the guardian stands still. From the side it strides forward. The extra leg makes both views work.','Guardians GodsAndMonsters']]],
 ['Greek Antiquities','Sully · Denon',[
 ['Which goddess holds her drapery at the hips without either arm?','Venus de Milo','Two large pieces of marble meet at the hips. The folds of the cloth disguise the join.','GodsAndMonsters Marble'],
 ['Who lands on the prow of a stone ship above a staircase?','Winged Victory of Samothrace','The ship is grey marble and the goddess white. One wing is a plaster reconstruction based on the other.','GodsAndMonsters Marble Voyages'],
 ['Which goddess reaches for an arrow as a small stag leaps beside her?','Diana of Versailles','The stag helps support the marble figure. The statue once stood in the Hall of Mirrors at Versailles.','GodsAndMonsters RoyalCourt']]],
 ['Italian Sculpture','Denon',[
 ['Which winged lover leans over a reclining woman whose arms form a circle?','Psyche Revived by Cupid’s Kiss','Look behind Canova’s couple for the vessel that sent Psyche into her enchanted sleep.','GodsAndMonsters Love Marble'],
 ['Which bound man seems to drift into sleep with one arm behind his head?','The Dying Slave','Michelangelo carved him for the tomb of Pope Julius II. The design changed and the figure never joined the tomb.','Marble Unfinished']]],
 ['Italian Painting','Denon',[
 ['Whose folded hands sit below a smile and a winding mountain road?','Mona Lisa','In 1911 the painting disappeared. More than two years later it resurfaced in Florence.','GrandHeist Portraits'],
 ['At which enormous wedding do musicians play below a pair of columns and a blue sky?','The Wedding Feast at Cana','Veronese painted the feast for a Venetian monastery dining hall. The guests once faced real diners.','Feasts Music Voyages'],
 ['Which Madonna sits inside a rocky grotto with an angel pointing across two infants?','Virgin of the Rocks','Leonardo painted two versions of this composition. In the London painting the angel no longer points.','HiddenDetails Leonardo']]],
 ['French Painting','Denon',[
 ['Who raises a tricolour above a barricade, with a boy beside her?','Liberty Leading the People','Delacroix painted the July Revolution of 1830. The woman combines an allegory with the street clothes of a Parisian.','Revolution Flags'],
 ['Which survivors wave cloth at a tiny ship on the horizon?','The Raft of the Medusa','Géricault studied a model of the raft and interviewed survivors of the 1816 shipwreck.','Voyages Survival'],
 ['Which emperor holds a crown above a kneeling woman in white?','The Coronation of Napoleon','David included Napoleon’s mother in a place of honour even though she missed the ceremony.','RoyalCourt HiddenDetails']]],
 ['French Sculpture','Richelieu',[
 ['Which pair of rearing horses fights the grip of their grooms in a glass-roofed court?','The Horses of Marly','Coustou made the pair for a royal watering place. Replicas now stand at the entrance to the Champs-Élysées.','RoyalCourt Horses'],
 ['Which reclining woman rests an arm on a stag beside hunting dogs?','Diana of Anet','This sculpture crowned a fountain at the château of Anet, home of Diane de Poitiers.','GodsAndMonsters RoyalCourt'],
 ['Which strongman has one hand caught in a tree as a lion attacks from behind?','Milo of Croton','The athlete tried to split a trunk with his bare hands. Puget substituted a lion for the wolves in the ancient story.','Legends Survival']]],
 ['Decorative Arts','Richelieu',[
 ['Which great chandelier hangs above a sea of crimson seats in the grand salon?','Grand Salon chandelier','The apartments bear Napoleon III’s name, but the emperor never lived here. They housed a government minister.','RoyalCourt Light'],
 ['Where does a long banquet table stretch between mirrors beneath glittering lights?','Grand Dining Room table','The Ministry of Finance occupied this wing until 1989. These rooms became part of the museum in 1993.','RoyalCourt Feasts']]]
]
export const clues = sections.flatMap(([section,wing,rows])=>rows.map(([question,title,fact,tags])=>
 ({section,wing,question,title,fact,tags:[section.replaceAll(' ',''),...tags.split(' ')]})))
