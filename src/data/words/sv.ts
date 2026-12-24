import type { WordBank } from '../../game/validate';
import { LATIN_CITIES } from './latinCities';
import { LATIN_NAMES } from './latinNames';

const animals = `
abborre,albatross,alligator,alpacka,anakonda,and,antilop,apa,armadillo|bältdjur,
babian,bagge,bandmask,bäver,bi,bisonoxe|bison,björn,blåmes,blåval,boa,bock,bofink,bulldogg,buffel,
delfin,dingo,dinosaurie,dromedar,duva,
ekorre,elefant,emu,ejder,
falk,fasan,fjäril,fladdermus,flamingo,flodhäst,fluga,forell,fågel,får,
gasell,gepard,get,gerbil,giraff,gnu,gorilla,gräshoppa,gris,groda,gädda,gås,gök,
haj,hamster,hare,hjort,hummer,humla,hund,häst,hyena,hök,höna,
igelkott,iguana,iller,isbjörn,
jaguar,järv,
kalkon,kamel,kanin,kanariefågel,katt,kattunge,kalv,kackerlacka,kenguru|känguru,koala,kobra,kondor,korp,krabba,kråka,krokodil,ko|kor,kyckling,kängururåtta,
lama,lammet|lamm,lax,leopard,lejon,lemur,loppa,lo,lodjur,lärka,
makrill,mammut,manet,mård,marsvin,mask,mink,mus,mullvad,mygga,myra,myrslok,
näbbdjur,näktergal,
orangutang,orm,oxe,
panda,papegoja,pelikan,pingvin,piraya,puma,påfågel,
råtta,räka,räv,ren,rödhake,rådjur,
salamander,sardin,sengångare,sill,sjöhäst,sjöstjärna,skalbagge,skata,skunk,sköldpadda,skorpion,snigel,sork,sparv,spindel,stare,stork,struts,säl,svala,svan,
tapir,tiger,tjur,tonfisk,torsk,trana,tupp,
uggla,uroxe,
val,valross,varg,vessla,vildsvin,
zebra,
ål,älg,åsna,örn,ödla
`;

const plants = `
ananas,apelsin,aprikos,ask,aubergine,avokado,
banan,basilika,bambu,björk,blåbär,blomkål,bok,bönor|böna,broccoli,brännässla,buske,
citron,chili,dadel,dill,druva,ek,enbär,en,
fikon,fläder,förgätmigej,
gran,gräs,grapefrukt,grönkål,gurka,gullviva,
hallon,havre,hasselnöt,hortensia,hyacint,
ingefära,iris,
jordgubbe,jordnöt,jasmin,
kaktus,kamomill,kanel,kastanj,kiwi,klöver,kokosnöt,kål,körsbär,kryddpeppar,krusbär,
lavendel,lime,lin,lind,lilja,lingon,lök,lönn,lotus,
majs,mandel,mango,maskros,melon,mossa,morot,mynta,
nejlika,näckros,nypon,
oliv,orkidé|orkide,
palm,papaya,paprika,persika,persilja,pion,plommon,potatis,pumpa,päron,
rabarber,råg,ris,ros,rosmarin,rädisa,rödbeta,
sallad,selleri,smultron,solros,spenat,sparris,svamp,syren,
tall,timjan,tomat,tulpan,
vallmo,vanilj,vattenmelon,vete,vinbär,violen|viol,vitlök,
zucchini,
äpple,ärta,
örter|ört
`;

const things = `
affisch,ankare,apparat,armband,
bad,badkar,ballong,band,bänk,bil,biljett,bok,bokhylla,boll,bord,borste,båt,brev,bricka,byxor,
cd,cykel,
dator,diskmaskin,docka,dörr,dragspel,dusch,
elgitarr,
fallskärm,fat,fiol,flaska,fläkt,flygplan,flöjt,fönster,fotboll,frimärke,
gaffel,gardin,glas,glasögon,gitarr,golv,gunga,
hammare,handduk,handske,hatt,helikopter,hink,hjälm,hus,hylla,hörlurar,
iglo,
jacka,
kaffekopp,kalender,kamera,kam,kanot,kartong,karta,kassaskåp,kastrull,kepa|keps,kniv,kjol,klocka,knapp,koffert,kopp,korg,krona,kudde,kylskåp,
lampa,lastbil,ljus,lock,lås,låda,
madrass,matta,mikrofon,mobil|mobiltelefon,mössa,mugg,
nyckel,nål,
paraply,penna,pengar,piano,plånbok,pussel,
radio,raket,rakhyvel,ring,robot,rullskridsko,
sax,schampo,sked,skjorta,sko,skrivbord,skruv,skruvmejsel,skåp,slips,smycke,soffa,spegel,spik,stege,stol,strumpa,strykjärn,sudd|suddgummi,säng,
tallrik,tandborste,tandkräm,tavla,telefon,tejp,tält,termometer,tröja,trumma,tv|teve,tvål,
ugn,ur,
vas,vagn,väska,väckarklocka,
xylofon,
yxa,
åra,
ägg,
öra
`;

const countries = `
Afghanistan,Albanien,Algeriet,Andorra,Angola,Antigua och Barbuda,Argentina,Armenien,Australien,Azerbajdzjan,
Bahamas,Bahrain,Bangladesh,Barbados,Belarus|Vitryssland,Belgien,Belize,Benin,Bhutan,Bolivia,Bosnien|Bosnien och Hercegovina,Botswana,Brasilien,Brunei,Bulgarien,Burkina Faso,Burundi,
Centralafrikanska republiken,Chile,Colombia,Costa Rica,Cypern,
Danmark,Djibouti,Dominica,Dominikanska republiken,
Ecuador,Egypten,Ekvatorialguinea,Elfenbenskusten,El Salvador,England,Eritrea,Estland,Eswatini,Etiopien,
Fiji,Filippinerna,Finland,Frankrike,Förenade Arabemiraten|Arabemiraten|Emiraten,
Gabon,Gambia,Georgien,Ghana,Grekland,Grenada,Grönland,Guatemala,Guinea,Guinea Bissau,Guyana,
Haiti,Holland|Nederländerna,Honduras,
Indien,Indonesien,Irak,Iran,Irland,Island,Israel,Italien,
Jamaica,Japan,Jemen,Jordanien,
Kambodja,Kamerun,Kanada,Kap Verde,Kazakstan,Kenya,Kina,Kirgizistan,Kiribati,Kongo,Komorerna,Kosovo,Kroatien,Kuba,Kuwait,
Laos,Lesotho,Lettland,Libanon,Liberia,Libyen,Liechtenstein,Litauen,Luxemburg,
Madagaskar,Malawi,Malaysia,Maldiverna,Mali,Malta,Marocko,Marshallöarna,Mauretanien,Mauritius,Mexiko,Mikronesien,Moçambique|Mocambique,Moldavien,Monaco,Mongoliet,Montenegro,Myanmar|Burma,
Namibia,Nauru,Nepal,Nicaragua,Niger,Nigeria,Nordkorea,Nordmakedonien|Makedonien,Norge,Nya Zeeland,
Oman,Pakistan,Palau,Palestina,Panama,Papua Nya Guinea,Paraguay,Peru,Polen,Portugal,Puerto Rico,
Qatar,
Rumänien,Rwanda,Ryssland,
Salomonöarna,Samoa,San Marino,Saudiarabien|Saudi,Schweiz,Senegal,Serbien,Seychellerna,Sierra Leone,Singapore,Skottland,Slovakien,Slovenien,Somalia,Spanien,Sri Lanka,Storbritannien|Brittanien|Förenade kungariket,Sudan,Surinam,Sverige,Sydafrika,Sydkorea|Korea,Sydsudan,Syrien,
Tadzjikistan,Taiwan,Tanzania,Tchad,Thailand,Tjeckien,Togo,Tonga,Trinidad och Tobago|Trinidad,Tunisien,Turkiet,Turkmenistan,Tuvalu,Tyskland,
Uganda,Ukraina,Ungern,Uruguay,USA|Amerika|Förenta staterna,Uzbekistan,
Vanuatu,Vatikanstaten|Vatikanen,Venezuela,Vietnam,Wales,
Zambia,Zimbabwe,
Österrike,Östtimor
`;

const cities = `${LATIN_CITIES},
Alingsås,Arvika,Boden,Enköping,Falkenberg,Gällivare,Haparanda,Härnösand,Hässleholm,Kalix,Karlshamn,Katrineholm,Kungsbacka,Kristinehamn,Landskrona,Lidköping,Ljungby,Mariestad,Mora,Motala,Nacka,Norrtälje,Nyköping,Oskarshamn,Piteå,Sandviken,Skövde,Sollentuna,Södertälje,Solna,Strängnäs,Trollhättan,Uddevalla,Vänersborg,Värnamo,Västervik,Ängelholm,Örnsköldsvik,Östersund,Åre
`;

const bank: WordBank = { names: LATIN_NAMES, animals, plants, things, countries, cities };
export default bank;
