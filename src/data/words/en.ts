import type { WordBank } from '../../game/validate';
import { LATIN_CITIES } from './latinCities';
import { LATIN_NAMES } from './latinNames';

const animals = `
aardvark,albatross,alligator,alpaca,anaconda,anchovy,ant,anteater,antelope,ape,armadillo,baboon,badger,bat,bear,beaver,bee,beetle,bison,blackbird,boar,buffalo,bull,bumblebee,butterfly,buzzard,
camel,canary,caribou,carp,cat,caterpillar,catfish,centipede,chameleon,cheetah,chicken,chimpanzee,chinchilla,chipmunk,clam,cobra,cockatoo,cockroach,cod,condor,coral,cougar,cow,coyote,crab,crane,cricket,crocodile,crow,cuckoo,
deer,dingo,dinosaur,dog,dolphin,donkey,dove,dragonfly,duck,dugong,eagle,eel,egret,elephant,elk,emu,ermine,falcon,ferret,finch,firefly,fish,flamingo,flea,fly,fox,frog,
gazelle,gecko,gerbil,gibbon,giraffe,gnat,gnu,goat,goldfish,goose,gorilla,grasshopper,grouse,guinea pig,gull,
hamster,hare,hawk,hedgehog,hen,heron,herring,hippopotamus|hippo,hornet,horse,hummingbird,husky,hyena,
ibex,ibis,iguana,impala,insect,jackal,jaguar,jellyfish,kangaroo,kingfisher,kitten,kiwi,koala,komodo dragon,krill,
ladybug|ladybird,lamb,lark,leech,lemming,lemur,leopard,lion,lizard,llama,lobster,locust,loon,lynx,
macaw,mackerel,magpie,mammoth,manatee,mandrill,mantis,marmot,meerkat,mink,mole,mongoose,monkey,moose,mosquito,moth,mouse,mule,mussel,
narwhal,newt,nightingale,octopus,okapi,opossum,orangutan,orca,ostrich,otter,owl,ox,oyster,
panda,panther,parrot,partridge,peacock,pelican,penguin,perch,pheasant,pig,pigeon,pike,piranha,platypus,polar bear,pony,porcupine,porpoise,possum,prawn,puffin,puma,puppy,python,
quail,quokka,rabbit,raccoon,ram,rat,rattlesnake,raven,reindeer,rhinoceros|rhino,robin,rooster,
salamander,salmon,sardine,scorpion,seagull,seahorse,seal,shark,sheep,shrimp,skunk,sloth,slug,snail,snake,sparrow,spider,squid,squirrel,starfish,stingray,stork,swallow,swan,swordfish,
tadpole,tapir,tarantula,termite,tiger,toad,tortoise,toucan,trout,tuna,turkey,turtle,
unicorn,urchin,vulture,viper,wallaby,walrus,warthog,wasp,weasel,whale,wildcat,wolf,wolverine,wombat,woodpecker,worm,
yak,zebra,zebu
`;

const plants = `
acacia,acorn,almond,aloe vera|aloe,apple,apricot,artichoke,asparagus,aubergine|eggplant,avocado,azalea,
bamboo,banana,barley,basil,bean,beech,beet|beetroot,begonia,birch,blackberry,blueberry,bluebell,broccoli,brussels sprout,buttercup,
cabbage,cactus,camellia,cardamom,carnation,carrot,cashew,cauliflower,cedar,celery,chamomile,cherry,chestnut,chickpea,chili|chilli,chive,cinnamon,clover,coconut,coffee,coriander,corn,cotton,cranberry,cress,crocus,cucumber,cumin,cypress,
daffodil,dahlia,daisy,dandelion,date,dill,elm,eucalyptus,fennel,fern,fig,fir,flax,
garlic,geranium,ginger,ginseng,grape,grapefruit,grass,guava,hazelnut,heather,hibiscus,holly,honeysuckle,hyacinth,
iris,ivy,jasmine,juniper,kale,kiwi,
lavender,leek,lemon,lentil,lettuce,lilac,lily,lime,linden,lotus,lychee,
magnolia,maize,mango,maple,marigold,melon,mint,moss,mulberry,mushroom,mustard,
nectarine,nettle,nutmeg,oak,oat,okra,olive,onion,orange,orchid,oregano,
palm,pansy,papaya,paprika,parsley,parsnip,passion fruit,pea,peach,peanut,pear,pepper,peppermint,persimmon,petunia,pine,pineapple,pistachio,plum,pomegranate,poplar,poppy,potato,pumpkin,
quince,quinoa,radish,raspberry,redwood,rhubarb,rice,rose,rosemary,rye,
saffron,sage,seaweed,sequoia,sesame,soybean|soy,spinach,spruce,strawberry,sugarcane,sunflower,sweet potato,sycamore,
tangerine,tea,thistle,thyme,tobacco,tomato,tulip,turnip,vanilla,violet,
walnut,watermelon,wheat,willow,wisteria,yam,yew,zucchini|courgette
`;

const things = `
accordion,airplane|aeroplane|plane,alarm,album,anchor,antenna,apron,arrow,axe,
backpack,badge,bag,ball,balloon,bandage,banjo,barrel,basket,bat,bathtub,battery,bed,bell,belt,bench,bicycle|bike,binoculars,blanket,blender,boat,bolt,book,bookshelf,boot,bottle,bow,bowl,box,bracelet,brick,bridge,broom,brush,bucket,bulb,bus,button,
cabinet,cable,cake,calculator,calendar,camera,candle,cane,cannon,canoe,cap,car,card,carpet,cart,castle,chain,chair,chalk,charger,chess,chimney,clip,clock,cloth,coat,coin,comb,compass,computer,cone,cork,couch,crayon,crown,cup,cupboard,curtain,cushion,
dart,desk,diamond,dice,dish,doll,door,drill,drum,dryer,
earring,easel,elevator,engine,envelope,eraser,
fan,faucet,fence,flag,flashlight,flute,folder,fork,fountain,frame,fridge|refrigerator,frisbee,funnel,
garage,gate,glass,glasses,globe,glove,glue,gold,guitar,gun,
hairbrush,hammer,hammock,handbag,hanger,harp,hat,headphones,heater,helicopter,helmet,hinge,hook,hose,house,
ice,igloo,ink,iron,
jacket,jar,jeans,jewel,jug,jar,
kettle,key,keyboard,kite,knife,knob,
ladder,lamp,lantern,laptop,lever,lid,lighter,lipstick,lock,
magnet,map,marble,mask,mat,match,mattress,medal,microphone,microwave,mirror,mitten,mixer,money,monitor,mop,motorcycle,mouse,mug,
nail,napkin,necklace,needle,net,newspaper,notebook,
oar,oven,
paddle,paint,pan,pants,paper,parachute,pen,pencil,perfume,phone|telephone,piano,picture,pillow,pin,pipe,plate,pliers,plug,pocket,pot,printer,purse,puzzle,
quilt,
racket,radio,rake,razor,remote,ribbon,ring,robot,rocket,rope,rug,ruler,
sack,sail,sandal,satellite,saw,saxophone,scale,scarf,scissors,screen,screw,screwdriver,shampoo,shelf,shell,shield,ship,shirt,shoe,shovel,shower,sink,skateboard,ski,skirt,sled,slipper,soap,sock,sofa,spade,speaker,spoon,stamp,stapler,statue,stone,stool,stove,straw,submarine,suitcase,sunglasses,sweater,swing,sword,
table,tablet,tank,tap,tape,teapot,telescope,television|tv,tent,thermometer,ticket,tie,tissue,toaster,toilet,tongs,toothbrush,toothpaste,torch,towel,tower,toy,tractor,train,trampoline,tray,trophy,truck,trumpet,tub,tyre|tire,
umbrella,uniform,
vacuum cleaner|vacuum,van,vase,vest,violin,
wagon,wallet,wardrobe,washing machine,watch,wheel,wheelbarrow,whistle,window,wire,
xylophone,yacht,yarn,yoyo|yo-yo,zipper
`;

const countries = `
Afghanistan,Albania,Algeria,Andorra,Angola,Antigua and Barbuda|Antigua,Argentina,Armenia,Australia,Austria,Azerbaijan,
Bahamas,Bahrain,Bangladesh,Barbados,Belarus,Belgium,Belize,Benin,Bhutan,Bolivia,Bosnia and Herzegovina|Bosnia,Botswana,Brazil,Brunei,Bulgaria,Burkina Faso,Burundi,
Cambodia,Cameroon,Canada,Cape Verde,Central African Republic,Chad,Chile,China,Colombia,Comoros,Congo|Democratic Republic of the Congo|DR Congo,Costa Rica,Croatia,Cuba,Cyprus,Czechia|Czech Republic,
Denmark,Djibouti,Dominica,Dominican Republic,
East Timor|Timor Leste,Ecuador,Egypt,El Salvador,England,Equatorial Guinea,Eritrea,Estonia,Eswatini|Swaziland,Ethiopia,
Fiji,Finland,France,Gabon,Gambia,Georgia,Germany,Ghana,Greece,Greenland,Grenada,Guatemala,Guinea,Guinea Bissau,Guyana,
Haiti,Holland|Netherlands|The Netherlands,Honduras,Hungary,
Iceland,India,Indonesia,Iran,Iraq,Ireland,Israel,Italy,Ivory Coast|Cote dIvoire,
Jamaica,Japan,Jordan,Kazakhstan,Kenya,Kiribati,Kosovo,Kuwait,Kyrgyzstan,
Laos,Latvia,Lebanon,Lesotho,Liberia,Libya,Liechtenstein,Lithuania,Luxembourg,
Madagascar,Malawi,Malaysia,Maldives,Mali,Malta,Marshall Islands,Mauritania,Mauritius,Mexico,Micronesia,Moldova,Monaco,Mongolia,Montenegro,Morocco,Mozambique,Myanmar|Burma,
Namibia,Nauru,Nepal,New Zealand,Nicaragua,Niger,Nigeria,North Korea,North Macedonia|Macedonia,Norway,
Oman,Pakistan,Palau,Palestine,Panama,Papua New Guinea,Paraguay,Peru,Philippines,Poland,Portugal,Puerto Rico,
Qatar,Romania,Russia,Rwanda,
Saint Kitts and Nevis,Saint Lucia,Saint Vincent,Samoa,San Marino,Sao Tome and Principe,Saudi Arabia|Saudi,Scotland,Senegal,Serbia,Seychelles,Sierra Leone,Singapore,Slovakia,Slovenia,Solomon Islands,Somalia,South Africa,South Korea|Korea,South Sudan,Spain,Sri Lanka,Sudan,Suriname,Sweden,Switzerland,Syria,
Taiwan,Tajikistan,Tanzania,Thailand,Togo,Tonga,Trinidad and Tobago|Trinidad,Tunisia,Turkey|Turkiye,Turkmenistan,Tuvalu,
Uganda,Ukraine,United Arab Emirates|UAE|Emirates,United Kingdom|UK|Britain|Great Britain,United States|USA|America|United States of America|US,Uruguay,Uzbekistan,
Vanuatu,Vatican|Vatican City,Venezuela,Vietnam,Wales,Yemen,Zambia,Zimbabwe
`;

const bank: WordBank = { names: LATIN_NAMES, animals, plants, things, countries, cities: LATIN_CITIES };
export default bank;
