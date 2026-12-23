import type { Film } from '@/types/table';

// Stock, maker, type and ISO are real. The shelf, the prices and the people
// are made up. Roll 25 is ours.

const site: Record<string, string> = {
  Kodak: 'https://www.kodak.com',
  Ilford: 'https://www.ilfordphoto.com',
  Fujifilm: 'https://www.fujifilm.com',
  CineStill: 'https://cinestillfilm.com',
  Foma: 'https://www.foma.cz',
  Lomography: 'https://www.lomography.com',
};

const type: Record<string, string> = { C: 'colour', S: 'slide', B: 'bw' };

const keeper: Record<string, string> = {
  O: 'Odile V.',
  T: 'Tomás R.',
  W: 'Wen L.',
  P: 'Priya S.',
  B: 'Bram K.',
};

// stock|maker|type|iso|rolls|paid|best before|shot/total|rating|good for|keeper|cold
const shelf = `
Portra 160|Kodak|C|160|3|13.5|2027-09||4|portraits,fine grain|O|1
Portra 400|Kodak|C|400|8|15|2028-02|22/36|5|portraits,travel,forgiving|P|1
Portra 800|Kodak|C|800|2|18.25|2027-05||4|night,portraits|O|1
Ektar 100|Kodak|C|100|4|12.75|2027-11|9/36|4|landscape,fine grain|W|1
Gold 200|Kodak|C|200|11|8.5|2027-03|31/36|4|travel,cheap,daylight|T|0
UltraMax 400|Kodak|C|400|6|9.25|2026-10||3|street,cheap|T|0
ColorPlus 200|Kodak|C|200|5|7.75|2027-01||3|cheap,daylight|B|0
Tri-X 400|Kodak|B|400|9|9.5|2028-06|14/36|5|street,pushes well,contrasty|B|1
T-Max 100|Kodak|B|100|2|10|2027-08||4|landscape,fine grain|W|1
Ektachrome E100|Kodak|S|100|1|21|2027-04|5/36|5|landscape,daylight|W|1
HP5 Plus|Ilford|B|400|12|8.25|2029-01|30/36|5|street,pushes well,forgiving|B|0
FP4 Plus|Ilford|B|125|4|8.25|2028-10||4|portraits,fine grain|O|0
Delta 100|Ilford|B|100|2|10.5|2028-03||4|landscape,fine grain|W|1
Delta 400|Ilford|B|400|3|10.5|2027-12||3|street|P|1
Pan F Plus|Ilford|B|50|1|9.75|2026-08|2/36|4|landscape,fine grain,contrasty|W|1
XP2 Super|Ilford|B|400|2|9|2027-06||3|travel,forgiving|P|0
Velvia 50|Fujifilm|S|50|1|24|2026-05||5|landscape,contrasty|W|1
Provia 100F|Fujifilm|S|100|2|22.5|2027-07|11/36|4|landscape,travel|P|1
Superia X-TRA 400|Fujifilm|C|400|0|9|2025-11||3|street,cheap|T|0
Neopan Acros 100 II|Fujifilm|B|100|2|12|2028-04||5|night,fine grain|O|1
CineStill 800T|CineStill|C|800|3|17|2027-02|18/36|5|night,tungsten|T|1
CineStill 50D|CineStill|C|50|1|16|2027-10||4|daylight,fine grain|O|1
Fomapan 100 Classic|Foma|B|100|7|5.5|2028-08||3|cheap,landscape|B|0
Lomography Color Negative 800|Lomography|C|800|2|12.5|2027-04|27/36|3|night,travel|T|0
House Roll No. 7 (hand-rolled from a bulk tin nobody labelled, probably HP5)|House|B|400|1|0|2026-01|3/24|2|contrasty|B|0
`;

export const films: readonly Film[] = shelf
  .trim()
  .split('\n')
  .map((line, i) => {
    const [stock, maker, t, iso, rolls, paid, month, roll, rating, tags, who, cold] =
      line.split('|');
    const [shot, total] = roll ? roll.split('/').map(Number) : [null, 36];
    return {
      id: String(i + 1).padStart(2, '0'),
      stock,
      maker,
      type: type[t],
      iso: Number(iso),
      rolls: Number(rolls),
      paid: Number(paid),
      bestBefore: `${month}-01`,
      onRoll: shot,
      rollTotal: total ?? 36,
      rating: Number(rating),
      goodFor: tags.split(','),
      keeper: keeper[who],
      cold: cold === '1',
      site: site[maker] ?? '',
    };
  });
