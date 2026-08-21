import type { Locale } from "./config";

const phrases: Record<Exclude<Locale, "en">, Record<string, string>> = {
  sw: {
    "About us": "Kuhusu sisi",
    "Broadcasting peace. Building community.":
      "Kutangaza amani. Kujenga jamii.",
    "A community radio network founded by the Catholic Diocese of Arua and shaped by the voices of Northern Uganda.":
      "Mtandao wa redio ya jamii ulioanzishwa na Jimbo Katoliki la Arua na kuongozwa na sauti za Kaskazini mwa Uganda.",
    Awards: "Tuzo",
    "Recognition rooted in service.": "Utambuzi unaotokana na huduma.",
    "The awards matter because they reflect the trust, discipline and community impact behind every broadcast.":
      "Tuzo hizi zinaakisi uaminifu, nidhamu na athari kwa jamii katika kila matangazo.",
    "Our history": "Historia yetu",
    "More than twenty years on the air.": "Zaidi ya miaka ishirini hewani.",
    "The story of a community that never gave up on the radio it proudly calls “our radio.”":
      "Hadithi ya jamii ambayo haikuacha redio inayoita kwa fahari ‘redio yetu.’",
    "Careers & bids": "Ajira na zabuni",
    "Do work that reaches millions.": "Fanya kazi inayowafikia mamilioni.",
    "Bring your talent, curiosity and commitment to a media organisation built around service.":
      "Leta kipaji, udadisi na kujitolea kwako katika shirika la habari linalojengwa juu ya huduma.",
    "Contact us": "Wasiliana nasi",
    "We want to hear from you.": "Tunataka kusikia kutoka kwako.",
    "Have a story, question, song request or partnership idea? Start the conversation here.":
      "Una habari, swali au wazo la ushirikiano? Anza mazungumzo hapa.",
    "Radio Pacis newsroom": "Chumba cha habari cha Radio Pacis",
    "Find the story that matters.": "Pata habari yenye umuhimu.",
    "The latest reporting appears first. Search by words, topic or publication date to explore our newsroom archive.":
      "Habari mpya huonekana kwanza. Tafuta kwa maneno, mada au tarehe ya kuchapishwa.",
    Programmes: "Vipindi",
    "There’s always something worth hearing.":
      "Daima kuna jambo la thamani la kusikiliza.",
    "Faith, news, music, culture and conversations made for the communities we serve.":
      "Imani, habari, muziki, utamaduni na mazungumzo kwa jamii tunazohudumia.",
    "Podcasts & audio": "Podikasti na sauti",
    "Radio Pacis, whenever you’re ready.":
      "Radio Pacis, wakati wowote unapokuwa tayari.",
    "Take trusted reports, interviews and community voices with you. Listen, search, change playback speed or download an episode for later.":
      "Beba habari za kuaminika, mahojiano na sauti za jamii. Sikiliza, tafuta au pakua kipindi.",
    "Official weekly schedule": "Ratiba rasmi ya wiki",
    "Your week, on air.": "Wiki yako, hewani.",
    "Filter the verified lineup, add programmes to your calendar, and enable broadcast reminders.":
      "Chuja ratiba iliyothibitishwa, ongeza vipindi kwenye kalenda na uwashe vikumbusho.",
    "Our people": "Watu wetu",
    "The voices behind the voice.": "Sauti zilizo nyuma ya sauti.",
    "Journalists, presenters, technicians and leaders united by a commitment to community service.":
      "Waandishi, watangazaji, mafundi na viongozi waliounganishwa na huduma kwa jamii.",
    "Support us": "Tuunge mkono",
    "Keep trusted community radio on air.":
      "Weka redio ya jamii inayoaminika hewani.",
    "Your support helps local voices travel farther, equips our journalists and keeps vital information free to every listener.":
      "Msaada wako hupeleka sauti za eneo mbali zaidi na kuweka habari muhimu bure kwa wasikilizaji.",
  },
  fr: {
    "About us": "À propos",
    "Broadcasting peace. Building community.":
      "Diffuser la paix. Bâtir la communauté.",
    "A community radio network founded by the Catholic Diocese of Arua and shaped by the voices of Northern Uganda.":
      "Un réseau de radio communautaire fondé par le diocèse catholique d’Arua et façonné par les voix du nord de l’Ouganda.",
    Awards: "Distinctions",
    "Recognition rooted in service.":
      "Une reconnaissance fondée sur le service.",
    "The awards matter because they reflect the trust, discipline and community impact behind every broadcast.":
      "Ces distinctions reflètent la confiance, la rigueur et l’impact communautaire de chaque émission.",
    "Our history": "Notre histoire",
    "More than twenty years on the air.": "Plus de vingt ans à l’antenne.",
    "The story of a community that never gave up on the radio it proudly calls “our radio.”":
      "L’histoire d’une communauté fidèle à la station qu’elle appelle fièrement « notre radio ».",
    "Careers & bids": "Carrières et appels d’offres",
    "Do work that reaches millions.":
      "Un travail qui touche des millions de personnes.",
    "Bring your talent, curiosity and commitment to a media organisation built around service.":
      "Apportez votre talent, votre curiosité et votre engagement à un média voué au service.",
    "Contact us": "Nous contacter",
    "We want to hear from you.": "Nous voulons vous entendre.",
    "Have a story, question, song request or partnership idea? Start the conversation here.":
      "Vous avez une information, une question ou une idée de partenariat ? Échangeons ici.",
    "Radio Pacis newsroom": "Rédaction de Radio Pacis",
    "Find the story that matters.": "Trouvez l’information qui compte.",
    "The latest reporting appears first. Search by words, topic or publication date to explore our newsroom archive.":
      "Les reportages récents apparaissent en premier. Recherchez par mots, sujet ou date.",
    Programmes: "Émissions",
    "There’s always something worth hearing.":
      "Il y a toujours quelque chose qui mérite d’être écouté.",
    "Faith, news, music, culture and conversations made for the communities we serve.":
      "Foi, actualités, musique, culture et échanges conçus pour nos communautés.",
    "Podcasts & audio": "Podcasts et audio",
    "Radio Pacis, whenever you’re ready.":
      "Radio Pacis, quand vous le souhaitez.",
    "Take trusted reports, interviews and community voices with you. Listen, search, change playback speed or download an episode for later.":
      "Emportez reportages fiables, entretiens et voix communautaires. Écoutez, recherchez ou téléchargez un épisode.",
    "Official weekly schedule": "Programme hebdomadaire officiel",
    "Your week, on air.": "Votre semaine à l’antenne.",
    "Filter the verified lineup, add programmes to your calendar, and enable broadcast reminders.":
      "Filtrez la grille vérifiée, ajoutez des émissions au calendrier et activez les rappels.",
    "Our people": "Notre équipe",
    "The voices behind the voice.": "Les voix derrière la voix.",
    "Journalists, presenters, technicians and leaders united by a commitment to community service.":
      "Journalistes, animateurs, techniciens et responsables unis au service de la communauté.",
    "Support us": "Nous soutenir",
    "Keep trusted community radio on air.":
      "Maintenez une radio communautaire fiable à l’antenne.",
    "Your support helps local voices travel farther, equips our journalists and keeps vital information free to every listener.":
      "Votre soutien porte les voix locales plus loin et garde l’information essentielle accessible à tous.",
  },
  ar: {
    "About us": "من نحن",
    "Broadcasting peace. Building community.": "نبث السلام. ونبني المجتمع.",
    "A community radio network founded by the Catholic Diocese of Arua and shaped by the voices of Northern Uganda.":
      "شبكة إذاعية مجتمعية أسستها أبرشية أروا الكاثوليكية وصاغتها أصوات شمال أوغندا.",
    Awards: "الجوائز",
    "Recognition rooted in service.": "تقدير راسخ في الخدمة.",
    "The awards matter because they reflect the trust, discipline and community impact behind every broadcast.":
      "تعكس الجوائز الثقة والانضباط والأثر المجتمعي وراء كل بث.",
    "Our history": "تاريخنا",
    "More than twenty years on the air.": "أكثر من عشرين عامًا على الهواء.",
    "The story of a community that never gave up on the radio it proudly calls “our radio.”":
      "قصة مجتمع لم يتخلّ عن المحطة التي يسميها بفخر إذاعتنا.",
    "Careers & bids": "الوظائف والعطاءات",
    "Do work that reaches millions.": "اعمل عملاً يصل إلى الملايين.",
    "Bring your talent, curiosity and commitment to a media organisation built around service.":
      "قدّم موهبتك وفضولك والتزامك لمؤسسة إعلامية قائمة على الخدمة.",
    "Contact us": "اتصل بنا",
    "We want to hear from you.": "نريد أن نسمع منك.",
    "Have a story, question, song request or partnership idea? Start the conversation here.":
      "لديك قصة أو سؤال أو فكرة شراكة؟ ابدأ الحوار هنا.",
    "Radio Pacis newsroom": "غرفة أخبار راديو باسيس",
    "Find the story that matters.": "اعثر على القصة المهمة.",
    "The latest reporting appears first. Search by words, topic or publication date to explore our newsroom archive.":
      "تظهر أحدث التقارير أولاً. ابحث بالكلمات أو الموضوع أو تاريخ النشر.",
    Programmes: "البرامج",
    "There’s always something worth hearing.": "هناك دائمًا ما يستحق الاستماع.",
    "Faith, news, music, culture and conversations made for the communities we serve.":
      "إيمان وأخبار وموسيقى وثقافة وحوارات للمجتمعات التي نخدمها.",
    "Podcasts & audio": "البودكاست والصوت",
    "Radio Pacis, whenever you’re ready.": "راديو باسيس، عندما تكون مستعدًا.",
    "Take trusted reports, interviews and community voices with you. Listen, search, change playback speed or download an episode for later.":
      "خذ التقارير الموثوقة والمقابلات وأصوات المجتمع معك. استمع أو ابحث أو نزّل حلقة.",
    "Official weekly schedule": "الجدول الأسبوعي الرسمي",
    "Your week, on air.": "أسبوعك على الهواء.",
    "Filter the verified lineup, add programmes to your calendar, and enable broadcast reminders.":
      "صفّ الجدول الموثق وأضف البرامج إلى تقويمك وفعّل التذكيرات.",
    "Our people": "فريقنا",
    "The voices behind the voice.": "الأصوات خلف الصوت.",
    "Journalists, presenters, technicians and leaders united by a commitment to community service.":
      "صحفيون ومذيعون وفنيون وقادة يجمعهم الالتزام بخدمة المجتمع.",
    "Support us": "ادعمنا",
    "Keep trusted community radio on air.":
      "أبقِ الإذاعة المجتمعية الموثوقة على الهواء.",
    "Your support helps local voices travel farther, equips our journalists and keeps vital information free to every listener.":
      "يساعد دعمك الأصوات المحلية على الوصول أبعد ويبقي المعلومات المهمة متاحة للجميع.",
  },
};
export function translatePhrase(locale: Locale, value: string) {
  return locale === "en" ? value : phrases[locale][value] || value;
}
