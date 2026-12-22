export interface RoomItem {
  id: string;
  dev: 'Phone' | 'Computer';
  name: string;
  who: string;
  x: number;
  y: number;
  w: number;
  h: number;
  open?: number;
  dashed?: number;
  q: string;
  rec: string;
  tag: string;
  rows: [string, string, number?][];
  note: string;
}

export interface MillTypePreset {
  id: 'rice' | 'sugar' | 'flour' | 'dal' | 'oil';
  label: string;
  lead: string;
  scaleNote: string;
  lotTag: string;
  roomOverrides: Record<
    string,
    Partial<Pick<RoomItem, 'q' | 'rec' | 'tag' | 'rows' | 'note'>>
  >;
}

export const MILL_TYPES: MillTypePreset[] = [
  {
    id: 'rice',
    label: 'Rice Mill',
    lead: 'Then Interp runs it. Trucks at the gate, quality cuts, godown stock, milling yield, bags, dispatch and payments, all on one record.',
    scaleNote: 'Example rice mill · Site plan · 1 : 500',
    lotTag: 'Lot P-0241',
    roomOverrides: {},
  },
  {
    id: 'sugar',
    label: 'Sugar Mill',
    lead: 'Cane weighbridge slips, Pol % & Brix lab cuts, crushing batches, sugar/molasses/bagasse yield, godown bags, dispatch and farmer cane payments.',
    scaleNote: 'Example sugar mill · Site plan · 1 : 500',
    lotTag: 'Lot S-0412',
    roomOverrides: {
      gate: {
        tag: 'Slip 118',
        rows: [['Vehicle', 'UP 14 GT 7721'], ['From', 'Harbans Singh, Muzaffarnagar'], ['Procurement', 'Cane Society'], ['Token', '118', 1]],
      },
      weigh: {
        tag: 'Lot S-0412',
        rows: [['Loaded trolley', '22,840 kg'], ['Empty trolley', '5,640 kg'], ['Net cane', '17,200 kg', 1]],
      },
      lab: {
        q: 'How sweet is the cane?',
        rec: 'Juice Lab',
        tag: 'Pol & Brix',
        rows: [['Brix %', '19.4%'], ['Pol %', '16.2%'], ['Binding / trash cut', '1.5% · 258 kg'], ['Payable cane', '16,942 kg', 1]],
        note: 'Trash and moisture deductions apply automatically to compute payable cane weight.',
      },
      paddy: {
        rec: 'Cane Yard',
        tag: 'Lot S-0412',
        rows: [['Stacked today', '16,942 kg'], ['Priority crush', 'FIFO queue'], ['Yard balance', '48,500 kg', 1]],
      },
      mill: {
        q: 'What did the cane give?',
        rec: 'Crushing Shift A',
        tag: 'Batch C-304',
        rows: [['Cane crushed', '16,942 kg'], ['White sugar', '1,864 kg · 11.0%', 1], ['Molasses', '762 kg · 4.5%'], ['Bagasse', '4,913 kg · 29.0%'], ['Press mud', '593 kg · 3.5%']],
      },
      pack: {
        rows: [['PP bags, 50 kg', '37'], ['Loose sugar', '14 kg'], ['Packed', '1,864 kg', 1]],
      },
      rice: {
        q: 'How much sugar is ready?',
        rows: [['M-30 Grade', '37 bags'], ['S-30 Grade', '52 bags'], ['Free to sell', '89 bags', 1]],
      },
    },
  },
  {
    id: 'flour',
    label: 'Flour Mill',
    lead: 'Wheat arrival at the gate, moisture & gluten checks, silo storage, roller mill yield (Atta, Maida, Suji, Bran), bagging and distributor dispatch.',
    scaleNote: 'Example flour mill · Site plan · 1 : 500',
    lotTag: 'Lot W-0189',
    roomOverrides: {
      gate: {
        tag: 'Token 062',
        rows: [['Vehicle', 'MP 09 HG 5510'], ['From', 'Shyam Patidar, Sehore'], ['Bought through', 'Mandi'], ['Token', '062', 1]],
      },
      weigh: {
        tag: 'Lot W-0189',
        rows: [['Loaded truck', '24,100 kg'], ['Empty truck', '7,900 kg'], ['Net wheat', '16,200 kg', 1]],
      },
      lab: {
        q: 'How good is the wheat?',
        rec: 'Grain Lab',
        tag: '3 samples',
        rows: [['Moisture', '12.4%'], ['Hectolitre wt', '78.5 kg/hl'], ['Foreign matter cut', '0.8% · 130 kg'], ['Payable wheat', '16,070 kg', 1]],
      },
      paddy: {
        rec: 'Wheat Silo 2',
        tag: 'Lot W-0189',
        rows: [['Silo intake', '16,070 kg'], ['Older lot W-0174', 'to B1-cleaning'], ['In Silo 2', '64,000 kg', 1]],
      },
      mill: {
        q: 'What did the wheat give?',
        rec: 'Roller Batch F-92',
        tag: 'Shift A',
        rows: [['Wheat milled', '16,070 kg'], ['Atta / Maida', '12,213 kg · 76%', 1], ['Suji / Rawa', '964 kg · 6%'], ['Chokar (Bran)', '2,571 kg · 16%'], ['Refraction', '322 kg · 2%']],
      },
      pack: {
        rows: [['Atta 10 kg', '600 bags'], ['Maida 50 kg', '124 bags'], ['Packed', '12,200 kg', 1]],
      },
      rice: {
        q: 'How much flour is ready?',
        rows: [['Atta 10 kg', '600 bags'], ['Maida 50 kg', '124 bags'], ['Free to sell', '724 bags', 1]],
      },
    },
  },
  {
    id: 'dal',
    label: 'Dal Mill',
    lead: 'Raw pulse procurement, moisture & foreign-matter cuts, grading, splitting & polishing batches, churi/chilka by-products and wholesale dispatch.',
    scaleNote: 'Example dal mill · Site plan · 1 : 500',
    lotTag: 'Lot D-0094',
    roomOverrides: {
      weigh: {
        tag: 'Lot D-0094',
        rows: [['Loaded truck', '16,400 kg'], ['Empty truck', '6,200 kg'], ['Net chana/tur', '10,200 kg', 1]],
      },
      lab: {
        q: 'How good is the pulse?',
        rec: 'Pulse Lab',
        tag: 'Sample check',
        rows: [['Moisture', '11.2%'], ['Damaged / weevil', '1.4%'], ['Quality cut', '143 kg'], ['Payable pulse', '10,057 kg', 1]],
      },
      mill: {
        q: 'What did the pulse give?',
        rec: 'Batch D-71',
        tag: 'Shift A',
        rows: [['Raw pulse in', '10,057 kg'], ['Finished Dal', '7,442 kg · 74%', 1], ['Churi / Brokens', '1,106 kg · 11%'], ['Chilka (Husk)', '1,307 kg · 13%'], ['Dust', '202 kg · 2%']],
      },
    },
  },
  {
    id: 'oil',
    label: 'Oil Mill',
    lead: 'Oilseed arrival, oil-content lab testing, expeller & solvent extraction recovery, crude/refined oil tanks, DOC/khal stock and tanker dispatch.',
    scaleNote: 'Example oil mill · Site plan · 1 : 500',
    lotTag: 'Lot O-0315',
    roomOverrides: {
      weigh: {
        tag: 'Lot O-0315',
        rows: [['Loaded truck', '19,800 kg'], ['Empty truck', '6,800 kg'], ['Net mustard seed', '13,000 kg', 1]],
      },
      lab: {
        q: 'What is the oil content?',
        rec: 'Oilseed Lab',
        tag: 'Soxhlet test',
        rows: [['Moisture', '8.2%'], ['Oil %', '41.5%'], ['FFA / Cut', '0.5% · 65 kg'], ['Payable seed', '12,935 kg', 1]],
      },
      mill: {
        q: 'What did the seed give?',
        rec: 'Expeller Batch E-44',
        tag: 'Shift A',
        rows: [['Seed crushed', '12,935 kg'], ['Mustard Oil', '4,915 kg · 38%', 1], ['Khal / Cake', '7,761 kg · 60%'], ['Process loss', '259 kg · 2%']],
      },
    },
  },
];

export const ROOMS: RoomItem[] = [
  {
    id: 'gate', dev: 'Phone', name: 'Gate', who: 'Gate guard', x: 40, y: 520, w: 130, h: 140,
    q: 'Who is at the gate?', rec: 'Gate entry', tag: 'Token 014',
    rows: [['Vehicle', 'CG 04 MK 3318'], ['From', 'Ramesh Sahu, Kurud'], ['Bought through', 'Mandi'], ['Token', '014', 1]],
    note: 'The guard logs the truck, driver and seller once. The token follows the lot from here.',
  },
  {
    id: 'weigh', dev: 'Phone', name: 'Weighbridge', who: 'Weighbridge operator', x: 190, y: 520, w: 330, h: 140, open: 1,
    q: 'How much came in?', rec: 'Weighment', tag: 'Lot P-0241',
    rows: [['Loaded truck', '18,460 kg'], ['Empty truck', '6,180 kg'], ['Net paddy', '12,280 kg', 1]],
    note: 'Weigh the truck full, then empty. Net weight is worked out and saved on the lot with the slip.',
  },
  {
    id: 'lab', dev: 'Phone', name: 'Quality lab', who: 'Quality checker', x: 40, y: 250, w: 190, h: 250,
    q: 'How good is the paddy?', rec: 'Quality check', tag: '3 samples',
    rows: [['Moisture', '17.6%'], ['Sample ratio', '66.8%'], ['Quality cut', '1.2% · 147 kg'], ['Payable paddy', '12,133 kg', 1]],
    note: "Samples are averaged and your cut rule runs by itself. The seller's payable weight is set here.",
  },
  {
    id: 'paddy', dev: 'Phone', name: 'Raw Store', who: 'Godown in-charge', x: 230, y: 250, w: 330, h: 250,
    q: 'Where is it stacked?', rec: 'Bay 3', tag: 'Lot P-0241',
    rows: [['Stacked today', '12,133 kg'], ['Older lot P-0236', 'to mill first'], ['On hand in bay 3', '31,800 kg', 1]],
    note: 'Every lot has a bay. The oldest paddy goes to the mill first, so nothing sits and spoils.',
  },
  {
    id: 'mill', dev: 'Phone', name: 'Mill house', who: 'Supervisor', x: 560, y: 250, w: 340, h: 250,
    q: 'What did the paddy give?', rec: 'Batch M-118', tag: 'Shift A',
    rows: [['Paddy in', '12,133 kg'], ['Head rice', '7,644 kg · 63%', 1], ['Broken', '849 kg · 7%'], ['Husk', '2,669 kg · 22%'], ['Bran', '728 kg · 6%'], ['Dust', '243 kg · 2%']],
    note: 'Input against output for every batch, shift and machine. Recovery is worked out as you go.',
  },
  {
    id: 'pack', dev: 'Phone', name: 'Packing', who: 'Packing staff', x: 600, y: 520, w: 260, h: 140,
    q: 'How many bags?', rec: 'Packing', tag: 'Batch M-118',
    rows: [['PP bags, 50 kg', '120'], ['Jute bags, 25 kg', '64'], ['Loose', '44 kg'], ['Packed', '7,600 kg', 1]],
    note: 'Bags are counted by type and weight. Finished stock goes up as they are stitched.',
  },
  {
    id: 'rice', dev: 'Phone', name: 'Finished Store', who: 'Godown in-charge', x: 900, y: 250, w: 260, h: 250,
    q: 'How much rice is ready?', rec: 'Finished stock', tag: 'Grade A',
    rows: [['PP 50 kg', '120 bags'], ['Jute 25 kg', '64 bags'], ['Booked for SO-61', '80 bags'], ['Free to sell', '104 bags', 1]],
    note: 'Stock by batch, grade and bag type. Sales can see what is free before they promise it.',
  },
  {
    id: 'dispatch', dev: 'Phone', name: 'Dispatch', who: 'Sales and dispatch', x: 880, y: 520, w: 280, h: 140,
    q: 'What goes out today?', rec: 'Sales order SO-61', tag: 'LR 4471',
    rows: [['Ordered', '80 bags · 4,000 kg'], ['Truck weight check', '4,020 kg'], ['Lorry receipt', '4471'], ['Status', 'Dispatched', 1]],
    note: 'Order, loading slip, truck weight and lorry receipt sit on one record.',
  },
  {
    id: 'office', dev: 'Computer', name: 'Office', who: 'Accounts', x: 40, y: 40, w: 290, h: 190,
    q: 'Who do we owe? Who owes us?', rec: 'Accounts', tag: 'Today',
    rows: [['Seller payable, P-0241', '₹2,85,126'], ['Paid by NEFT', '₹2,00,000'], ['Still to pay', '₹85,126', 1], ['Buyer due, SO-61', '₹1,72,000']],
    note: 'Payables and dues come straight from the lots and orders. Day book and trial balance stay current.',
  },
  {
    id: 'staff', dev: 'Computer', name: 'Staff room', who: 'HR', x: 330, y: 40, w: 190, h: 190,
    q: 'Who is on shift?', rec: 'Shift A', tag: 'Today',
    rows: [['On shift', '23'], ['In the mill house', '9'], ['Late', '2'], ['On leave', '1', 1]],
    note: 'Attendance with a photo and location. People are linked to the shifts and machines they run.',
  },
  {
    id: 'new', dev: 'Phone', name: 'New room', who: 'Your step', x: 520, y: 40, w: 240, h: 190, dashed: 1,
    q: "A step we haven't drawn?", rec: 'Made for you', tag: 'Custom',
    rows: [['Parboiling', 'add it'], ['Second mill', 'add it'], ['Your own check', 'add it', 1]],
    note: "If your mill does something the plan doesn't show yet, we draw the room and build it.",
  },
];

export const ROUTE = 'M-14 716H105V590H355V510H135V375H395H730V590H870V375H1030V590H1100V716H1214';

export const STOPS: Record<string, [number, number]> = {
  gate: [105, 590],
  weigh: [355, 590],
  lab: [135, 375],
  paddy: [395, 375],
  mill: [730, 375],
  pack: [730, 590],
  rice: [1030, 375],
  dispatch: [1030, 590],
  office: [185, 135],
};

export const LOT_STEPS: [string, string, string][] = [
  ['gate', 'Truck CG 04 MK 3318 arrives with paddy from Kurud.', 'Token 014'],
  ['weigh', 'Weighed full and empty. The slip is saved on the lot.', '12,280 kg net'],
  ['lab', 'Three samples. Moisture is over 17%, so your cut rule applies.', '12,133 kg payable'],
  ['paddy', 'Stacked in bay 3, behind older lot P-0236.', 'Bay 3'],
  ['mill', 'Batch M-118 on shift A. Head rice recovery comes out at 63%.', '7,644 kg head rice'],
  ['pack', '120 PP bags and 64 jute bags, stitched and counted.', '184 bags'],
  ['rice', 'Into finished stock. 80 bags are booked for order SO-61.', '104 bags free'],
  ['dispatch', 'Loaded, weighed and sent with lorry receipt 4471.', '4,000 kg out'],
  ['office', "The seller's payable and the buyer's due are already in accounts.", '₹85,126 to pay'],
];

export const BEFORE_AFTER: [string, string][] = [
  ['Weighbridge slips sent as photos on the phone.', 'Weights saved on the lot. Net worked out.'],
  ['Moisture cuts done on a calculator.', 'Samples averaged. Your cut rule applied.'],
  ['Godown stock in a register, counted by hand.', 'Stock by bay and lot. Oldest goes out first.'],
  ['Yield known when the month closes.', 'Recovery for every batch and shift.'],
  ['Payments chased on phone calls.', 'Who owes whom, every evening.'],
];

export const SCHEDULE: [string, string, string, string][] = [
  ['Gate', 'Gate guard', 'Trucks, drivers, sellers, tokens', 'gate'],
  ['Weighbridge', 'Weighbridge operator', 'Loaded and empty weights, slips', 'weigh'],
  ['Quality lab', 'Quality checker', 'Moisture, samples, cuts', 'lab'],
  ['Raw Store', 'Godown in-charge', 'Bays, lots, issues to the mill', 'paddy'],
  ['Mill house', 'Supervisor', 'Batches, shifts, machines, yield', 'mill'],
  ['Packing', 'Packing staff', 'Bags by type and weight', 'pack'],
  ['Finished Store', 'Godown in-charge', 'Finished stock by grade', 'rice'],
  ['Dispatch', 'Sales and dispatch', 'Orders, loading, lorry receipts', 'dispatch'],
  ['Office', 'Accounts', 'Payables, receipts, bank, day book', 'office'],
  ['Staff room', 'HR', 'Staff, attendance, shifts, pay', 'staff'],
  ['Everywhere', 'You', 'Everything, on your phone', 'all'],
];

export const EVENING = {
  when: 'Today, 7:00 pm',
  rows: [
    ['Paddy in', '6 trucks', '68,420 kg'],
    ['Payable to sellers', '', '₹16,07,870'],
    ['Milled', 'recovery 63.4%', '41,200 kg'],
    ['Rice ready', '', '1,240 bags'],
    ['Dispatched', '3 orders', '12,000 kg'],
    ['Cash and bank', '', '₹18,42,300'],
  ] as [string, string, string][],
  alert: 'Bay 2 lot P-0219 has waited 21 days.',
};

export const REVISIONS: [string, string, string][] = [
  ['A', 'Visit', 'We walk your mill with you, from the gate to the dispatch bay, and meet the people at each step.'],
  ['B', 'Drawing', 'You get your mill on one sheet: every room, who works there and where work changes hands.'],
  ['C', 'Set up', 'Your godowns, machines, bag types, rates and cut rules go in. Your team gets their logins.'],
  ['D', 'First day', "Your team starts with us beside them. We fix what doesn't fit while they work."],
];

export const NOTES: string[] = [
  'Weights in kilograms and quintals. Money in rupees, written the Indian way.',
  'Paddy bought from farmers, mandis and government lots, each kept apart.',
  'Your moisture and quality cut rules, not a fixed formula.',
  'Bags as you pack them: PP, jute, government bags or loose.',
  'Gate and weighbridge on a phone. Office on a computer.',
  'Each person sees only their room. Rates and payments stay with the office and you.',
  'Every report downloads to Excel or PDF. Data is backed up every week.',
  'Works in several languages, so each person reads it in theirs.',
];

export const FAQS: [string, string][] = [
  ['Do we need a new weighbridge?', 'No. Your weighbridge stays. The operator enters the weights on a phone, or we connect the bridge where it allows.'],
  ['Can you match our moisture cut rule?', 'Yes. We set your own rule during setup. The checker enters the samples and the cut is worked out the same way every time.'],
  ['Who can see rates and payments?', 'Only the people you allow. The gate guard sees the gate, the checker sees quality, and the office and you see the money.'],
  ['We run two godowns and a second mill. Does that fit?', 'Yes. Each godown and mill is a room on your drawing. Stock moves between them on the record.'],
  ['Do we have to change how we pack or bill?', 'No. Your bag types, grades and bill formats go in during setup.'],
  ['What happens if the internet drops at the gate?', 'Entries wait on the phone and sync when the signal comes back.'],
  ['Can we get our data out?', 'Yes. Every report downloads to Excel or PDF, and a weekly backup is kept for you.'],
];

export const LANDING_COPY: Record<string, Record<string, string>> = {
  en: {
    nav_plan: 'The plan',
    nav_lot: 'One lot',
    nav_teams: 'Teams',
    nav_faq: 'Questions',
    btn_visit: 'Book a visit',
    btn_login: 'Login',
    hero_title: 'We draw your mill first.',
    hero_lead: 'Then Interp runs it. Trucks at the gate, quality cuts, godown stock, milling yield, bags, dispatch and payments, all on one record.',
    hero_follow: 'Follow one lot',
    plan_foot: "Pick a room to see that team's screen.",
    h_changes: 'Five things you stop chasing.',
    h_lot: 'Follow one lot from the road to the buyer.',
    p_lot: 'Lot P-0241, an example. Every step adds to the same record.',
    h_teams: 'Everyone gets their own room.',
    p_teams: 'Rates and payments stay with the office and you.',
    h_evening: 'Your mill at seven in the evening.',
    h_start: 'First we visit. Then we draw.',
    p_start: 'The drawing is how we agree on what you get, before anything is set up.',
    h_notes: 'Made for how a mill counts.',
    h_faq: 'Questions owners ask.',
    h_visit: 'Book a visit.',
    p_visit: 'We come to your mill, walk it with you and draw it. You keep the drawing.',
    f_title: 'Drawing request',
    f_name: 'Your name',
    f_mill: 'Mill',
    f_town: 'Town',
    f_phone: 'Phone',
    f_legend: 'Draw first',
    footer_desc: 'Complete rice mill operations on one record — gate entry, weighbridge, quality cuts, godown stock, milling yield, dispatch and payments.',
  },
  hi: {
    nav_plan: 'नक्शा',
    nav_lot: 'एक लॉट',
    nav_teams: 'टीमें',
    nav_faq: 'सवाल',
    btn_visit: 'विज़िट बुक करें',
    btn_login: 'लॉगिन',
    hero_title: 'पहले हम आपकी मिल का नक्शा बनाते हैं।',
    hero_lead: 'फिर Interp इसे चलाता है। गेट पर ट्रक, क्वालिटी कटौती, गोदाम स्टॉक, मिलिंग रिकवरी, बोरियाँ, डिस्पैच और पेमेंट — सब एक ही रिकॉर्ड में।',
    hero_follow: 'एक लॉट देखें',
    plan_foot: 'टीम की स्क्रीन देखने के लिए किसी भी कमरे पर क्लिक करें।',
    h_changes: 'पाँच चीज़ें जिनका पीछा करना बंद होगा।',
    h_lot: 'सड़क से खरीदार तक एक लॉट को फॉलो करें।',
    p_lot: 'लॉट P-0241, एक उदाहरण। हर कदम इसी एक रिकॉर्ड में जुड़ता है।',
    h_teams: 'हर किसी को अपना अलग कमरा मिलता है।',
    p_teams: 'रेट और पेमेंट की जानकारी सिर्फ ऑफिस और आपके पास रहती है।',
    h_evening: 'शाम सात बजे आपकी मिल का हाल।',
    h_start: 'पहले हम आते हैं। फिर नक्शा बनाते हैं।',
    p_start: 'सेटअप से पहले नक्शे के ज़रिए तय होता है कि आपको क्या मिलेगा।',
    h_notes: 'मिल के हिसाब-किताब के लिए बनाया गया।',
    h_faq: 'मिल मालिकों के आम सवाल।',
    h_visit: 'विज़िट बुक करें।',
    p_visit: 'हम आपकी मिल पर आते हैं, आपके साथ घूमकर नक्शा बनाते हैं। नक्शा आपका रहता है।',
    f_title: 'ड्राइंग अनुरोध',
    f_name: 'आपका नाम',
    f_mill: 'मिल का नाम',
    f_town: 'शहर / जिला',
    f_phone: 'फ़ोन नंबर',
    f_legend: 'पहले क्या बनाएं',
    footer_desc: 'चावल मिल का पूरा संचालन एक ही रिकॉर्ड पर — गेट एंट्री, धर्मकांटा, क्वालिटी कटौती, गोदाम स्टॉक, मिलिंग, डिस्पैच और पेमेंट।',
  },
  pa: {
    nav_plan: 'ਨਕਸ਼ਾ',
    nav_lot: 'ਇੱਕ ਲਾਟ',
    nav_teams: 'ਟੀਮਾਂ',
    nav_faq: 'ਸਵਾਲ',
    btn_visit: 'ਵਿਜ਼ਿਟ ਬੁੱਕ ਕਰੋ',
    btn_login: 'ਲੌਗਇਨ',
    hero_title: 'ਪਹਿਲਾਂ ਅਸੀਂ ਤੁਹਾਡੀ ਮਿੱਲ ਦਾ ਨਕਸ਼ਾ ਬਣਾਉਂਦੇ ਹਾਂ।',
    hero_lead: "ਫਿਰ Interp ਇਸਨੂੰ ਚਲਾਉਂਦਾ ਹੈ। ਗੇਟ 'ਤੇ ਟਰੱਕ, ਕੁਆਲਿਟੀ ਕਟੌਤੀ, ਗੋਦਾਮ ਸਟਾਕ, ਮਿਲਿੰਗ, ਬੋਰੀਆਂ, ਡਿਸਪੈਚ ਅਤੇ ਭੁਗਤਾਨ — ਸਭ ਇੱਕੋ ਰਿਕਾਰਡ ਵਿੱਚ।",
    hero_follow: 'ਇੱਕ ਲਾਟ ਦੇਖੋ',
    plan_foot: "ਟੀਮ ਦੀ ਸਕ੍ਰੀਨ ਦੇਖਣ ਲਈ ਕਿਸੇ ਵੀ ਕਮਰੇ 'ਤੇ ਕਲਿੱਕ ਕਰੋ।",
    h_changes: 'ਪੰਜ ਚੀਜ਼ਾਂ ਜਿਨ੍ਹਾਂ ਪਿੱਛੇ ਭੱਜਣਾ ਬੰਦ ਹੋਵੇਗਾ।',
    h_lot: 'ਸੜਕ ਤੋਂ ਖਰੀਦਦਾਰ ਤੱਕ ਇੱਕ ਲਾਟ ਨੂੰ ਦੇਖੋ।',
    p_lot: 'ਲਾਟ P-0241, ਇੱਕ ਉਦਾਹਰਨ। ਹਰ ਕਦਮ ਇਸੇ ਰਿਕਾਰਡ ਵਿੱਚ ਜੁੜਦਾ ਹੈ।',
    h_teams: 'ਹਰ ਟੀਮ ਨੂੰ ਆਪਣਾ ਵੱਖਰਾ ਕਮਰਾ ਮਿਲਦਾ ਹੈ।',
    p_teams: 'ਰੇਟ ਅਤੇ ਭੁਗਤਾਨ ਸਿਰਫ਼ ਦਫ਼ਤਰ ਅਤੇ ਤੁਹਾਡੇ ਕੋਲ ਰਹਿੰਦੇ ਹਨ।',
    h_evening: 'ਸ਼ਾਮ ਸੱਤ ਵਜੇ ਤੁਹਾਡੀ ਮਿੱਲ।',
    h_start: 'ਪਹਿਲਾਂ ਅਸੀਂ ਆਉਂਦੇ ਹਾਂ। ਫਿਰ ਨਕਸ਼ਾ ਬਣਾਉਂਦੇ ਹਾਂ।',
    p_start: 'ਸੈੱਟਅੱਪ ਤੋਂ ਪਹਿਲਾਂ ਨਕਸ਼ੇ ਰਾਹੀਂ ਤੈਅ ਹੁੰਦਾ ਹੈ ਕਿ ਤੁਹਾਨੂੰ ਕੀ ਮਿਲੇਗਾ।',
    h_notes: 'ਮਿੱਲ ਦੇ ਹਿਸਾਬ-ਕਿਤਾਬ ਲਈ ਬਣਾਇਆ ਗਿਆ।',
    h_faq: 'ਮਿੱਲ ਮਾਲਕਾਂ ਦੇ ਸਵਾਲ।',
    h_visit: 'ਵਿਜ਼ਿਟ ਬੁੱਕ ਕਰੋ।',
    p_visit: 'ਅਸੀਂ ਤੁਹਾਡੀ ਮਿੱਲ ਆਉਂਦੇ ਹਾਂ, ਤੁਹਾਡੇ ਨਾਲ ਘੁੰਮ ਕੇ ਨਕਸ਼ਾ ਬਣਾਉਂਦੇ ਹਾਂ।',
    f_title: 'ਡਰਾਇੰਗ ਬੇਨਤੀ',
    f_name: 'ਤੁਹਾਡਾ ਨਾਮ',
    f_mill: 'ਮਿੱਲ',
    f_town: 'ਸ਼ਹਿਰ',
    f_phone: 'ਫ਼ੋਨ',
    f_legend: 'ਪਹਿਲਾਂ ਕੀ ਬਣਾਈਏ',
    footer_desc: "ਚਾਵਲ ਮਿੱਲ ਦਾ ਪੂਰਾ ਕੰਮ ਇੱਕੋ ਰਿਕਾਰਡ 'ਤੇ — ਗੇਟ, ਕੰਡਾ, ਕੁਆਲਿਟੀ, ਗੋਦਾਮ, ਮਿਲਿੰਗ, ਡਿਸਪੈਚ ਅਤੇ ਭੁਗਤਾਨ।",
  },
  mr: {
    nav_plan: 'आराखडा',
    nav_lot: 'एक लॉट',
    nav_teams: 'टीम्स',
    nav_faq: 'प्रश्न',
    btn_visit: 'भेट बुक करा',
    btn_login: 'लॉगिन',
    hero_title: 'आधी आम्ही तुमच्या मिलचा आराखडा काढतो.',
    hero_lead: 'मग Interp ती चालवते. गेटवरील ट्रक, गुणवत्ता कपात, गोदाम साठा, मिलिंग उत्पन्न, पोती, डिस्पॅच आणि पेमेंट — सर्व एकाच नोंदीत.',
    hero_follow: 'एक लॉट पहा',
    h_visit: 'भेट बुक करा.',
  },
  gu: {
    nav_plan: 'નકશો',
    nav_lot: 'એક લોટ',
    nav_teams: 'ટીમો',
    nav_faq: 'પ્રશ્નો',
    btn_visit: 'મુલાકાત બુક કરો',
    btn_login: 'લોગિન',
    hero_title: 'પહેલા અમે તમારી મિલનો નકશો બનાવીએ છીએ.',
    hero_lead: 'પછી Interp તેને ચલાવે છે. ગેટ પર ટ્રક, ગુણવત્તા કાપ, ગોડાઉન સ્ટોક, મિલિંગ, બેગ્સ, ડિસ્પેચ અને પેમેન્ટ — બધું એક જ રેકોર્ડ પર.',
    hero_follow: 'એક લોટ જુઓ',
    h_visit: 'મુલાકાત બુક કરો.',
  },
  bn: {
    nav_plan: 'নকশা',
    nav_lot: 'একটি লট',
    nav_teams: 'টিম',
    nav_faq: 'প্রশ্ন',
    btn_visit: 'ভিজিট বুক করুন',
    btn_login: 'লগইন',
    hero_title: 'প্রথমে আমরা আপনার মিলের নকশা আঁকি।',
    hero_lead: 'তারপর Interp এটি চালায়। গেটে ট্রাক, মান যাচাই, গুদাম স্টক, মিলিং, বস্তা, ডিসপ্যাচ এবং পেমেন্ট — সব এক রেকর্ডে।',
    hero_follow: 'একটি লট দেখুন',
    h_visit: 'ভিজিট বুক করুন।',
  },
};
