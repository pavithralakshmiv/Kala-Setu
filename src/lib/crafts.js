// Heritage content. Descriptions are short, general overviews of widely documented crafts.
// They deliberately avoid specific dates and unverifiable claims. Verify details with the GI Registry,
// the Ministry of Textiles / Development Commissioner (Handicrafts) or local cultural bodies before publishing more detail.
// lon/lat are used only to place markers on the illustrative map.

export const CRAFT_STATES = [
  { slug: 'rajasthan', name: 'Rajasthan', lon: 74.2, lat: 26.6, art: 'pottery', crafts: [
    { name: 'Blue Pottery', about: 'Glazed pottery from Jaipur, known for cobalt-blue and turquoise floral patterns. It is made from a quartz-based dough rather than ordinary clay.' },
    { name: 'Block Printing', about: 'Fabric printed with hand-carved wooden blocks and natural or mineral dyes, associated with Sanganer and Bagru.' },
    { name: 'Wooden Handicrafts', about: 'Carved and painted wooden furniture, boxes and figures made in several towns of the state.' },
  ] },
  { slug: 'karnataka', name: 'Karnataka', lon: 76.2, lat: 14.8, art: 'wood', crafts: [
    { name: 'Channapatna Toys', about: 'Lacquer-finished wooden toys and beads turned on a lathe in and around Channapatna, coloured with vegetable-based dyes.' },
    { name: 'Mysore Silk', about: 'Pure silk fabric associated with Mysuru, known for its soft drape and zari borders.' },
    { name: 'Bidriware', about: 'Metalware from Bidar: a zinc-based alloy blackened and inlaid with silver patterns.' },
  ] },
  { slug: 'tamil-nadu', name: 'Tamil Nadu', lon: 78.6, lat: 11.0, art: 'painting', crafts: [
    { name: 'Tanjore Paintings', about: 'Panel paintings from Thanjavur with rich colours, gesso relief and gold leaf, usually depicting deities.' },
    { name: 'Kanchipuram Silk', about: 'Heavy silk sarees from Kanchipuram, woven with contrast borders and zari.' },
    { name: 'Bronze Sculptures', about: 'Cast bronze icons made by the lost-wax method, long associated with the Chola-era tradition and still made in Swamimalai.' },
  ] },
  { slug: 'gujarat', name: 'Gujarat', lon: 71.4, lat: 22.8, art: 'textile', crafts: [
    { name: 'Bandhani', about: 'Tie-and-dye textile where tiny knots resist dye to form dotted patterns.' },
    { name: 'Patola', about: 'Double-ikat silk woven in Patan, where warp and weft are both resist-dyed before weaving.' },
    { name: 'Kutch Embroidery', about: 'Dense embroidery with mirror work, practised by several communities of the Kutch region.' },
  ] },
  { slug: 'west-bengal', name: 'West Bengal', lon: 87.8, lat: 23.5, art: 'metal', crafts: [
    { name: 'Kantha Embroidery', about: 'Running-stitch embroidery traditionally layered on reused cloth to make quilts and wraps.' },
    { name: 'Dokra Art', about: 'Metal casting by the lost-wax method, producing figurines and utility items.' },
    { name: 'Terracotta Crafts', about: 'Fired-clay work from places such as Bankura, famous for stylised horses and temple tiles.' },
  ] },
  { slug: 'odisha', name: 'Odisha', lon: 84.8, lat: 20.5, art: 'painting', crafts: [
    { name: 'Pattachitra', about: 'Cloth-based scroll painting in natural colours, with mythological themes and fine borders.' },
    { name: 'Sambalpuri Ikat', about: 'Hand-woven ikat textiles associated with western Odisha.' },
  ] },
  { slug: 'telangana', name: 'Telangana', lon: 79.0, lat: 17.9, art: 'textile', crafts: [
    { name: 'Pochampally Ikat', about: 'Ikat textiles with geometric patterns, woven around Bhoodan Pochampally.' },
    { name: 'Terracotta & Clay Craft', about: 'Everyday and decorative clay pottery made by potter (kumbhar) communities.' },
  ] },
  { slug: 'andhra-pradesh', name: 'Andhra Pradesh', lon: 79.9, lat: 15.7, art: 'wood', crafts: [
    { name: 'Kondapalli Toys', about: 'Light wooden toys and figurines painted with natural colours, made in Kondapalli.' },
    { name: 'Kalamkari', about: 'Hand-painted or block-printed cotton textiles coloured with natural dyes.' },
  ] },
  { slug: 'kerala', name: 'Kerala', lon: 76.6, lat: 10.2, art: 'metal', crafts: [
    { name: 'Aranmula Kannadi', about: 'Handmade metal-alloy mirrors from Aranmula, which reflect without glass.' },
    { name: 'Coconut-shell & Coir Craft', about: 'Everyday and decorative items made from coconut shell and coir fibre.' },
  ] },
  { slug: 'assam', name: 'Assam', lon: 92.6, lat: 26.3, art: 'bamboo', crafts: [
    { name: 'Bamboo & Cane Craft', about: 'Baskets, furniture, lights and utility items woven from bamboo and cane.' },
    { name: 'Muga & Eri Silk', about: 'Silks of the Assam region; Muga is known for its natural golden sheen.' },
  ] },
  { slug: 'bihar', name: 'Bihar', lon: 85.9, lat: 25.7, art: 'painting', crafts: [
    { name: 'Madhubani Painting', about: 'Folk painting from the Mithila region, with detailed line work and bold colours.' },
  ] },
  { slug: 'uttar-pradesh', name: 'Uttar Pradesh', lon: 80.6, lat: 27.0, art: 'textile', crafts: [
    { name: 'Banarasi Weaving', about: 'Silk brocade fabric woven in and around Varanasi with zari motifs.' },
    { name: 'Khurja Pottery', about: 'Glazed, hand-painted ceramics made in Khurja.' },
  ] },
  { slug: 'jammu-and-kashmir', name: 'Jammu and Kashmir', lon: 75.0, lat: 34.2, art: 'textile', crafts: [
    { name: 'Pashmina & Kani Weaving', about: 'Fine wool shawls hand-woven in the Kashmir valley.' },
    { name: 'Papier-mâché', about: 'Painted boxes and decor made from moulded paper pulp.' },
  ] },
  { slug: 'maharashtra', name: 'Maharashtra', lon: 75.7, lat: 19.4, art: 'textile', crafts: [
    { name: 'Paithani Weaving', about: 'Silk sarees from Paithan with woven peacock and floral motifs.' },
    { name: 'Warli Painting', about: 'Tribal wall art using simple geometric figures in white on earthy backgrounds.' },
  ] },
  { slug: 'madhya-pradesh', name: 'Madhya Pradesh', lon: 78.0, lat: 23.5, art: 'textile', crafts: [
    { name: 'Chanderi Weaving', about: 'Lightweight silk-cotton fabric from Chanderi.' },
    { name: 'Gond Art', about: 'Tribal painting built from dots and dashes, often depicting nature.' },
  ] },
  { slug: 'punjab', name: 'Punjab', lon: 75.4, lat: 31.0, art: 'textile', crafts: [
    { name: 'Phulkari', about: 'Floral embroidery in silk thread on cotton cloth.' },
  ] },
]

// Illustrative outline of India (lon, lat). NOT a survey-accurate or authoritative boundary.
export const INDIA_OUTLINE = [
  [74.5,36.9],[77.8,35.5],[79.5,34.5],[78.9,32.5],[79.3,31.0],[80.2,30.2],[81.0,30.2],[80.1,28.8],[84.0,27.3],[88.0,26.5],
  [88.1,27.9],[88.9,27.3],[89.8,26.8],[92.0,26.9],[92.6,28.0],[95.2,29.2],[97.2,28.2],[96.0,27.2],[95.0,26.0],[94.6,24.0],
  [93.4,22.9],[92.8,23.8],[92.2,24.5],[91.6,24.1],[91.2,23.0],[91.8,22.4],[90.0,22.0],[89.0,22.2],[88.1,21.6],[87.0,21.5],
  [86.5,20.2],[85.0,19.3],[83.0,17.6],[81.2,16.2],[80.2,15.5],[80.3,13.4],[79.9,11.5],[79.2,10.3],[78.1,8.9],[77.5,8.0],
  [76.4,9.2],[75.0,12.0],[74.0,15.0],[73.3,17.5],[72.8,19.1],[72.6,21.0],[73.0,21.6],[72.5,22.3],[72.2,21.2],[70.5,20.8],
  [69.0,22.3],[70.2,22.9],[68.5,23.5],[68.2,23.7],[70.0,24.2],[70.4,25.2],[70.5,25.8],[71.0,27.0],[70.2,28.0],[72.0,28.9],
  [73.8,29.9],[74.6,31.0],[74.3,32.5],[75.0,33.5],[74.4,34.5],[73.7,35.5],
]

export const FAQ = [
  { keys: ['blue pottery', 'jaipur'], a: 'Jaipur blue pottery is glazed, hand-painted ceramic known for cobalt-blue and turquoise patterns. It is made from a quartz-based dough instead of ordinary clay, so it needs gentle handling and is usually not meant for microwave use.' },
  { keys: ['channapatna', 'toy'], a: 'Channapatna toys are lathe-turned wooden toys finished with lacquer colours. They are made in and around Channapatna, Karnataka.' },
  { keys: ['bidri', 'bidar'], a: 'Bidriware is metalwork from Bidar: a zinc-based alloy, blackened and inlaid with silver designs. Keep it dry and wipe gently with a soft cloth.' },
  { keys: ['tanjore', 'thanjavur'], a: 'Tanjore paintings come from Thanjavur, Tamil Nadu: a wooden panel with gesso relief, gold leaf and rich colour, usually showing deities.' },
  { keys: ['kanchipuram', 'kanjivaram'], a: 'Kanchipuram sarees are heavy silk sarees woven with contrast borders and zari. Genuine ones are usually sold with a silk-mark or weaver-society tag.' },
  { keys: ['bandhani', 'tie dye', 'tie-dye'], a: 'Bandhani is a tie-and-dye technique where tiny knots resist dye to create dotted patterns. It is practised in Gujarat and Rajasthan.' },
  { keys: ['dokra', 'dhokra'], a: 'Dokra is a lost-wax metal casting technique used for figurines and utility items, practised in eastern and central India including West Bengal.' },
  { keys: ['kantha'], a: 'Kantha is a running-stitch embroidery from Bengal, traditionally made by layering reused cloth.' },
  { keys: ['terracotta', 'clay'], a: 'Terracotta is fired, unglazed clay. Pieces from potter communities across India are used for cookware, decor and ritual items.' },
  { keys: ['gift', 'present'], a: 'For gifts, handmade pottery, a Bandhani dupatta, a Channapatna toy, or a Bidri coaster set are popular. Use Explore and filter by price to find something in your budget.' },
  { keys: ['care', 'clean', 'wash'], a: 'Care differs by craft: wipe wood and metal with a dry cloth, hand-wash block-printed and Bandhani fabrics gently in cold water, and keep glazed pottery away from sudden temperature changes.' },
  { keys: ['authentic', 'genuine', 'fake'], a: 'Look for the artisan profile, the craft origin stated on the product, and the verified badge on KalaSetu. Ask the artisan questions on their storefront.' },
]

export function craftGuide(q = '') {
  const s = q.toLowerCase()
  const hit = FAQ.find((f) => f.keys.some((k) => s.includes(k)))
  if (hit) return hit.a
  for (const st of CRAFT_STATES) {
    if (s.includes(st.name.toLowerCase())) return `${st.name} is known for ${st.crafts.map((c) => c.name).join(', ')}. Open Explore India to see products from this region.`
    const c = st.crafts.find((c) => s.includes(c.name.toLowerCase().split(' ')[0]) && c.name.split(' ')[0].length > 3)
    if (c) return `${c.name} (${st.name}): ${c.about}`
  }
  return 'I can tell you about crafts like blue pottery, Channapatna toys, Bidriware, Bandhani, Dokra, Kantha or Tanjore paintings, or about a state such as Gujarat or Karnataka. Try asking about one of them.'
}
