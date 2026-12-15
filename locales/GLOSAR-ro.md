# Glosar pentru traducerea în română

Toate textele Cernega în română (interfață, pagini, nume și descrieri de exerciții) folosesc termenii de mai jos.
Scopul: o aplicație care sună ca un antrenor român, nu ca o traducere.

## Reguli generale

- **Adresare cu „tu”**, prietenos și direct: „Alege echipamentul”, „Începe antrenamentul”. Fără „dumneavoastră”.
- **Diacritice corecte, cu virgulă dedesubt**: ș, ț, Ș, Ț (U+0219, U+021B, U+0218, U+021A), niciodată ş/ţ cu sedilă. Plus ă, â, î.
- **Ghilimele românești**: „text”. Apostroful din engleză dispare: nu „workout-ul tău”, ci „antrenamentul tău”.
- **Majuscule doar la început** în titluri și butoane: „Istoricul antrenamentelor”, nu „Istoricul Antrenamentelor”.
- **Numere**: virgulă zecimală (2,5 kg), punct sau spațiu pentru mii (1.000), unitatea după spațiu (60 kg).
  Data: 14.12.2026. Ora: 18:30.
- **Plural românesc** (next-international, cheile `#zero`, `#one`, `#few`, `#other`):
  - `#one` → 1: „1 exercițiu”
  - `#few` → 0, 2–19 și numerele terminate în 01–19 (101, 115): „{count} exerciții”
  - `#other` → 20 și peste: „{count} de exerciții”
  - `#zero` (doar 0, cerut de bibliotecă): „0 exerciții” sau o formulare naturală.
- **Placeholderele rămân neatinse**: `{count}`, `{name}`, `{date}` etc. Se pot muta în propoziție, nu se traduc.
- **Emoji, HTML și Markdown** rămân cum sunt.
- Fără traduceri cuvânt cu cuvânt: se reformulează până sună natural în română.
- Numele brandului (Cernega) nu se traduce și nu se declină cu cratimă („Cernega” rămâne invariabil: „echipa Cernega”).

## Antrenament

| Engleză | Română | Note |
| --- | --- | --- |
| workout | antrenament | „workout session” tot antrenament |
| session (program) | sesiune | „Săptămâna 2, sesiunea 3” |
| set | set (pl. seturi) | consacrat în săli; nu „serie” |
| rep, reps | repetare, repetări | „8 repetări” |
| weight | greutate | |
| bodyweight | greutatea corpului | ca echipament: „Greutatea corpului” |
| rest, rest timer | pauză, cronometru de pauză | |
| warm-up | încălzire | |
| superset | superset | |
| drop set | drop set | |
| to failure | până la epuizare | |
| RPE / RIR | RPE / RIR | lăsate ca atare |
| 1RM (one-rep max) | 1RM (maximul pe o repetare) | explicația doar la prima apariție dintr-un text |
| volume | volum | |
| personal record (PR) | record personal | |
| progress | progres | |
| streak | serie de zile consecutive / zile la rând | „5 zile la rând” |
| routine | rutină | |
| program | program | |
| beginner / intermediate / advanced | începător / intermediar / avansat | |
| strength / hypertrophy / endurance | forță / hipertrofie / rezistență | |
| cardio, stretching, mobility | cardio, stretching, mobilitate | |
| shuffle (exercise) | schimbă (exercițiul) | „Schimbă” = alt exercițiu aleatoriu |
| leaderboard | clasament | |

## Echipament

| Engleză | Română |
| --- | --- |
| dumbbell(s) | ganteră, gantere |
| barbell | bară |
| EZ bar | bară EZ |
| kettlebell | kettlebell |
| (resistance) band | bandă elastică |
| weight plate | disc |
| pull-up bar | bară de tracțiuni |
| bench | bancă |
| machine | aparat |
| cable | scripete (aparat cu cablu) |
| medicine ball | minge medicinală |
| exercise ball / Swiss ball | minge de fitness |
| foam roller | rolă de masaj (foam roller) |
| Smith machine | aparat Smith |

## Mușchi

| Engleză | Română |
| --- | --- |
| chest | piept |
| back | spate |
| lats | dorsali |
| traps | trapez |
| shoulders | umeri |
| biceps | biceps |
| triceps | triceps |
| forearms | antebrațe |
| abdominals / abs | abdomen / abdominali |
| obliques | oblici |
| quadriceps / quads | cvadricepși |
| hamstrings | femurali (ischiogambieri) |
| glutes | fesieri |
| calves | gambe |
| abductors | abductori |
| adductors | aductori (nu „adductori”) |
| lower back | zona lombară |
| neck | gât |

## Mișcări (nume de exerciții)

Ordinea în română: **mișcarea + cu ce + cum/unde**. Termenul englez consacrat apare între paranteze doar
unde e numele pe care îl folosește lumea în sală.

| Engleză | Română |
| --- | --- |
| bench press | împins la piept cu bara (bench press) |
| incline / decline | înclinat / declinat |
| dumbbell press | împins cu gantere |
| overhead / shoulder press | împins deasupra capului / împins pentru umeri |
| deadlift | îndreptări (deadlift) |
| Romanian deadlift | îndreptări românești |
| squat | genuflexiuni (squat) |
| front squat | genuflexiuni cu bara în față |
| lunge | fandări |
| row | ramat |
| pull-up / chin-up | tracțiuni (priză largă / priză inversă) |
| pulldown | tras la helcometru (pulldown) |
| push-up | flotări |
| dip | flotări la paralele (dips) |
| curl | flexii (curl) |
| hammer curl | flexii ciocan |
| extension | extensii |
| fly / flye | fluturări |
| raise (lateral, front) | ridicări (laterale, frontale) |
| shrug | ridicări de umeri (shrugs) |
| crunch | abdomene (crunch) |
| sit-up | ridicări de trunchi (sit-up) |
| plank | planșă (plank) |
| hip thrust | împins din șold (hip thrust) |
| glute bridge | pod pentru fesieri |
| calf raise | ridicări pe vârfuri |
| leg press | presă pentru picioare |
| leg curl / leg extension | flexii pentru femurali / extensii pentru cvadricepși |
| good morning | good morning (aplecări cu bara) |
| clean / snatch / jerk | smuls (snatch), aruncat (clean & jerk), clean |
| kickback | extensii în spate (kickback) |
| pullover | pullover |
| grip: wide / close / neutral / reverse | priză largă / îngustă / neutră / inversă |
| seated / standing / lying | așezat / din picioare / culcat |
| one-arm / single-leg / alternating | cu o mână / pe un picior / alternativ |

## Aplicație

| Engleză | Română |
| --- | --- |
| sign in / log in | autentificare, conectează-te |
| sign up | creează cont |
| log out | deconectare |
| account | cont |
| settings | setări |
| profile | profil |
| history | istoric |
| statistics | statistici |
| tools / calculators | instrumente / calculatoare |
| BMI | IMC (indicele de masă corporală) |
| BMR | metabolism bazal (BMR) |
| TDEE | consum zilnic de calorii (TDEE) |
| heart rate zones | zone de puls |
| feedback | părere / feedback |
| premium, subscription | Premium, abonament |
| share | distribuie |
| loading… | se încarcă… |
