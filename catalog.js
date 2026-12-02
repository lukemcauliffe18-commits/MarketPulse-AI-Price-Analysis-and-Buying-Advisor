// Official series on FRED, predominantly BLS average-price observations.
// price: U.S. national city-average dollars per given unit, NOT retailer quotes.
// index: index points, NOT a purchasable item's dollar price.
const raw = [
['meat','Ground beef','APU0000703112','lb','price','🥩','per lb'],
['meat','Ground chuck','APU0000703111','lb','price','🥩','per lb'],
['meat','Sirloin steak','APU0000703613','lb','price','🥩','per lb'],
['meat','Beef steaks (all uncooked)','APU0000FC3101','lb','price','🥩','per lb'],
['meat','Chicken breast (boneless)','APU0000FF1101','lb','price','🍗','per lb'],
['meat','Whole chicken','APU0000706111','lb','price','🍗','per lb'],
['meat','Bacon','APU0000704111','lb','price','🥓','per lb'],
['meat','Pork chops','APU0000FD3101','lb','price','🥓','per lb'],
['produce','Bananas','APU0000711211','lb','price','🍌','per lb'],
['produce','Tomatoes','APU0000712311','lb','price','🍅','per lb'],
['produce','White potatoes','APU0000712112','lb','price','🥔','per lb'],
['produce','Romaine lettuce','APU0000FL2101','lb','price','🥬','per lb'],
['produce','Strawberries','APU0000711415','pint','price','🍓','per dry pint'],
['dairy','Eggs (Grade A large)','APU0000708111','dozen','price','🥚','per dozen'],
['dairy','Whole milk','APU0000709112','gallon','price','🥛','per gallon'],
['dairy','Butter (stick)','APU0000FS1101','lb','price','🧈','per lb'],
['dairy','Cheddar cheese','APU0000710212','lb','price','🧀','per lb'],
['dairy','Ice cream','APU0000710411','half-gallon','price','🍨','per half gallon'],
['pantry','White bread','APU0000702111','lb','price','🍞','per lb'],
['pantry','White rice','APU0000701312','lb','price','🍚','per lb'],
['pantry','White flour','APU0000701111','lb','price','🌾','per lb'],
['pantry','White sugar','APU0000715211','lb','price','🍬','per lb'],
['pantry','Dried beans','APU0000714233','lb','price','🫘','per lb'],
['pantry','Ground coffee','APU0000717311','lb','price','☕','per lb'],
['pantry','Chocolate chip cookies','APU0000702421','lb','price','🍪','per lb'],
['pantry','Potato chips','APU0000718311','16oz','price','🥔','per 16 oz'],
['drinks','Soft drinks (2 liters)','APU0000FN1101','2-liters','price','🥤','per 2-liter bottle'],
['drinks','Soft drinks (12 pack)','APU0000FN1102','12-pack','price','🥤','per 12-pack'],
['transport','Regular gasoline','APU000074714','gallon','price','⛽','per gallon'],
['transport','All-grade gasoline','APU000074715','gallon','price','⛽','per gallon'],
['transport','New & used vehicles (CPI)','CUSR0000SETA','index','index','🚘','CPI index points'],
['transport','Used cars & trucks (CPI)','CUSR0000SETA02','index','index','🚗','CPI index points'],
['utilities','Electricity','APU000072610','kWh','price','⚡','per kWh'],
['utilities','Piped natural gas','APU000072620','therm','price','🔥','per therm'],
['utilities','Heating oil #2','APU000072511','gallon','price','🛢️','per gallon'],
['clothing','All apparel (CPI)','CPIAPPSL','index','index','👕','CPI index points'],
['clothing','Women’s & girls’ apparel (CPI)','CUSR0000SAA2','index','index','🧥','CPI index points'],
['home','Household appliances (PPI)','WPU124','index','index','🍳','PPI index points'],
['home','Major appliances (PPI)','WPU1241','index','index','🧺','PPI index points']
];
const categories = [
{id:'all',name:'All categories',icon:'◈',description:'All published product prices and price indexes'},
{id:'meat',name:'Meat & poultry',icon:'🥩',description:'Compare cost per pound'},
{id:'produce',name:'Fresh produce',icon:'🥬',description:'Produce prices and seasonality'},
{id:'dairy',name:'Dairy & eggs',icon:'🥚',description:'Milk, eggs and refrigerated staples'},
{id:'pantry',name:'Pantry & snacks',icon:'🛒',description:'Everyday shelf-stable purchases'},
{id:'drinks',name:'Beverages',icon:'🥤',description:'Packaged soft-drink prices'},
{id:'transport',name:'Cars & fuel',icon:'⛽',description:'Fuel prices plus vehicle price indexes'},
{id:'utilities',name:'Home energy',icon:'⚡',description:'Electricity and heating prices'},
{id:'clothing',name:'Clothing',icon:'👕',description:'Apparel trend indexes (not store prices)'},
{id:'home',name:'Home appliances',icon:'🏠',description:'Producer price indexes (not checkout prices)'}
];
const catalog=raw.map(([category,name,series,unit,kind,emoji,unitLabel])=>({id:series.toLowerCase(),category,name,series,unit,kind,emoji,unitLabel,source:`https://fred.stlouisfed.org/series/${series}`}));
module.exports={catalog,categories};
