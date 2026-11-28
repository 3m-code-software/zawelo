"""Real Zawelo copy for pages whose reference wording was generic.

Consumed by tools/build_locales.py so that `npm run build:locales` stays the
single source of truth for every generated locale module. Do not edit the
generated lib/locales/*.js files by hand.
"""
import html
import re

# The 3 trips arrived from the reference with English headlines and the
# site-wide generic meta description on every locale.
TRIP_KEYS = (
    "trips/port-said-day-trip",
    "trips/alexandria-day-trip",
    "trips/fayoum-full-day-experience",
)

POLICY_KEYS = ("privacy", "terms", "cancellation-policy")

PAGE_COPY = {
    "ar": {
        "privacy": {
            "description": "سياسة خصوصية زاولو: نجمع بيانات الحجز فقط، لا نبيعها، ويمكنك طلب الاطلاع عليها أو تصحيحها أو حذفها.",
            "paragraph": "في زاولو نجمع فقط البيانات اللازمة لتأكيد إقامتك والتواصل معك: الاسم والبريد الإلكتروني ورقم الهاتف أو واتساب وتفاصيل الإقامة والرحلات المصاحبة. نستخدمها لإدارة حجزك والرد على استفساراتك، ولا نبيعها أو نشاركها مع أطراف أخرى سوى ما يلزم لتنفيذ رحلاتك. يمكنك إلغاء الاشتراك في النشرة في أي وقت، وطلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر البريد الإلكتروني أو واتساب زاولو.",
        },
        "terms": {
            "description": "شروط حجز زاولو: الطلبات تُؤكد عبر البريد أو واتساب، والدفع يتم في الفندق دون دفعة مقدمة.",
            "paragraph": "إرسالك طلب حجز عبر الموقع لا يُنشئ عقداً نهائياً؛ يظل طلباً حتى يؤكده فريق زاولو عبر البريد الإلكتروني أو واتساب مع رقم الحجز. السعر المعروض هو سعر الإقامة كما موضح في صفحة الغرفة، والدفع يتم في الفندق عند الوصول أو المغادرة دون دفعة مقدمة عبر الموقع. يُرجى إبلاغنا بأي تغيير في موعد الوصول أو عدد الضيوف قبل قدومك، وتخضع الرحلات المصاحبة لتأكيد مواعيدها مع فريقنا.",
        },
        "cancellation-policy": {
            "description": "سياسة إلغاء زاولو: يمكنك الإلغاء أو التعديل قبل الوصول عبر «إدارة حجزي» أو واتساب، ويتم تأكيد الإلغاء كتابةً.",
            "paragraph": "يمكنك إلغاء حجزك أو تعديله قبل موعد الوصول عبر «إدارة حجزي» أو عبر واتساب، وسنؤكد لك الإلغاء كتابةً. وبما أن الدفع يتم في الفندق فلا توجد دفعة مقدمة تُسترد، ويُشطب الحجز من نظامنا فوراً. الرحلات المصاحبة تُلغى مع الإقامة إلا إذا اتفقنا على غير ذلك. وللإلغاء في يوم الوصول نفسه تواصل معنا مباشرة لمراجعة الشروط.",
        },
        "account/login": {
            "description": "سجّل الدخول إلى حساب زاولو لمتابعة حجوزاتك وتفاصيل إقامتك بسهولة.",
            "replace": {
                "أهلاً بعودتك! سجّل الدخول لتطّلع على حجوزاتك ونقاطك.": "أهلاً بعودتك! سجّل الدخول لتتابع حجوزاتك وتفاصيل إقامتك.",
                "زيارتك الأولى؟ إنشاء حساب": "زيارتك الأولى؟ أنشئ حساباً لحجز أسرع.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "رحلة بورسعيد اليومية",
            "description": "رحلة يومية من زاولو بالجيزة إلى بورسعيد: مدخل قناة السويس والكورنيش، مع العودة مساءً. أرسل طلبك بدون دفع الآن.",
            "intro": "انطلق من زاولو في رحلة يوم كامل إلى بورسعيد على البحر المتوسط، حيث تزور مدخل قناة السويس ومعالم المدينة وتستمتع بجولة على الكورنيش قبل العودة إلى الجيزة مساءً. الرحلة مناسبة لضيوفنا الذين يريدون يوماً خارج القاهرة دون ترتيب المواصلات بأنفسهم.",
        },
        "trips/alexandria-day-trip": {
            "title": "رحلة الإسكندرية اليومية",
            "description": "رحلة يومية من زاولو إلى الإسكندرية: مكتبة الإسكندرية وقلعة قايتباي والكورنيش. أرسل طلبك بدون دفع الآن.",
            "intro": "اقضِ يوماً على البحر المتوسط مع رحلة زاولو إلى الإسكندرية؛ تشمل زيارة مكتبة الإسكندرية وقلعة قايتباي والكورنيش، مع وقت حر قبل العودة إلى الجيزة. نرتب لك المواعيد بما يناسب إقامتك في الفندق.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "تجربة الفيوم ليوم كامل",
            "description": "يوم كامل في الفيوم من زاولو: بحيرة قارون وعين السيلين وقرية تونس. أرسل طلبك بدون دفع الآن.",
            "intro": "اكتشف محافظة الفيوم في رحلة يوم كامل تنطلق من زاولو، وتزور بحيرة قارون وعين السيلين وقرية تونس الفنية مع مرافقنا. يوم هادئ بعيداً عن زحام القاهرة يجمع بين الطبيعة والمشاهدات الثقافية ويعود بك إلى الجيزة مساءً.",
        },
    },
    "en": {
        "privacy": {
            "description": "Zawelo privacy policy: we collect only booking data, never sell it, and you can ask to access, correct or delete it.",
            "paragraph": "At Zawelo we collect only the details needed to confirm your stay and contact you: name, email, phone or WhatsApp, stay dates and any trips you add. We use them to manage your booking and answer your questions, and we never sell or share them except where needed to deliver your trips. You can unsubscribe from the newsletter at any time and ask us by email or WhatsApp to see, correct or delete your data.",
        },
        "terms": {
            "description": "Zawelo booking terms: requests are confirmed by email or WhatsApp, and payment is made at the hotel with no prepayment.",
            "paragraph": "Sending a booking request on this website does not create a final contract; it stays a request until the Zawelo team confirms it by email or WhatsApp with a booking number. The displayed price is the room rate shown on the room page, and payment is made at the hotel on arrival or departure with no prepayment online. Please tell us about any change to your arrival time or guest count before you come, and added trips are subject to confirmation of their schedule by our team.",
        },
        "cancellation-policy": {
            "description": "Zawelo cancellation policy: cancel or amend before arrival via Manage my booking or WhatsApp, with written confirmation.",
            "paragraph": "You can cancel or amend your booking before arrival through Manage my booking or WhatsApp, and we will confirm the cancellation in writing. Since payment is made at the hotel there is no prepayment to refund, and the booking is removed from our system immediately. Added trips are cancelled with the stay unless we agree otherwise. For a cancellation on the arrival day itself, contact us directly to review the conditions.",
        },
        "account/login": {
            "description": "Log in to your Zawelo account to follow your bookings and stay details in one place.",
            "replace": {
                "Welcome back! Log in to see your bookings and points.": "Welcome back! Log in to follow your bookings and stay details.",
                "New here? Create account": "First stay with us? Create an account for faster booking.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Port Said Day Trip",
            "description": "A full-day trip from Zawelo in Giza to Port Said: the Suez Canal entrance and the waterfront, back in the evening. Request now, pay nothing today.",
            "intro": "Set off from Zawelo for a full day in Port Said on the Mediterranean, visiting the entrance of the Suez Canal and the city's landmarks before a walk along the waterfront and a return to Giza in the evening. It is ideal for guests who want a day outside Cairo without arranging their own transport.",
        },
        "trips/alexandria-day-trip": {
            "title": "Alexandria Day Trip",
            "description": "A day trip from Zawelo to Alexandria: the Bibliotheca Alexandrina, Qaitbay Citadel and the corniche. Request now, pay nothing today.",
            "intro": "Spend a day by the Mediterranean with our Alexandria trip from Zawelo, including the Bibliotheca Alexandrina, Qaitbay Citadel and the corniche, with free time before returning to Giza. We arrange the timings around your stay at the hotel.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Fayoum Full-Day Experience",
            "description": "A full day in Fayoum from Zawelo: Lake Qarun, Ain Siliyin and Tunis Village. Request now, pay nothing today.",
            "intro": "Discover Fayoum on a full-day trip departing from Zawelo, visiting Lake Qarun, Ain Siliyin and the artisan village of Tunis with our companion. A quiet day away from the crowds of Cairo, mixing nature and culture before returning to Giza in the evening.",
        },
    },
    "fr": {
        "privacy": {
            "description": "Politique de confidentialité de Zawelo : nous ne collectons que les données de réservation, ne les vendons jamais et vous pouvez les consulter, corriger ou supprimer.",
            "paragraph": "Chez Zawelo, nous ne collectons que les informations nécessaires pour confirmer votre séjour et vous contacter : nom, e-mail, téléphone ou WhatsApp, dates de séjour et excursions ajoutées. Nous les utilisons pour gérer votre réservation et répondre à vos questions, et ne les vendons ni ne les partageons sauf pour organiser vos excursions. Vous pouvez vous désabonner de la newsletter à tout moment et nous demander par e-mail ou WhatsApp de consulter, corriger ou supprimer vos données.",
        },
        "terms": {
            "description": "Conditions de réservation Zawelo : les demandes sont confirmées par e-mail ou WhatsApp et le paiement se fait à l'hôtel, sans acompte.",
            "paragraph": "L'envoi d'une demande de réservation sur ce site ne constitue pas un contrat définitif : elle reste une demande jusqu'à sa confirmation par l'équipe Zawelo par e-mail ou WhatsApp avec un numéro de réservation. Le prix affiché est celui de la chambre indiqué sur sa page, et le paiement s'effectue à l'hôtel à l'arrivée ou au départ, sans acompte en ligne. Merci de nous signaler tout changement d'heure d'arrivée ou de nombre de voyageurs avant votre venue ; les excursions ajoutées sont soumises à confirmation de leur planning par notre équipe.",
        },
        "cancellation-policy": {
            "description": "Conditions d'annulation Zawelo : annulez ou modifiez avant l'arrivée via Gérer ma réservation ou WhatsApp, avec confirmation écrite.",
            "paragraph": "Vous pouvez annuler ou modifier votre réservation avant l'arrivée via « Gérer ma réservation » ou WhatsApp, et nous vous confirmons l'annulation par écrit. Le paiement se faisant à l'hôtel, il n'y a pas d'acompte à rembourser, et la réservation est retirée de notre système immédiatement. Les excursions ajoutées sont annulées avec le séjour sauf accord contraire. Pour une annulation le jour même de l'arrivée, contactez-nous directement pour examiner les conditions.",
        },
        "account/login": {
            "description": "Connectez-vous à votre compte Zawelo pour suivre vos réservations et les détails de votre séjour.",
            "replace": {
                "Bon retour ! Connectez-vous pour voir vos réservations et vos points.": "Bon retour ! Connectez-vous pour suivre vos réservations et les détails de votre séjour.",
                "Nouveau ici ? Créer un compte": "Premier séjour chez nous ? Créez un compte pour réserver plus vite.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Excursion d'une journée à Port-Saïd",
            "description": "Une journée au départ de Zawelo à Gizeh vers Port-Saïd : l'entrée du canal de Suez et la corniche, retour le soir. Envoyez votre demande, sans paiement aujourd'hui.",
            "intro": "Partez de Zawelo pour une journée complète à Port-Saïd, sur la Méditerranée : l'entrée du canal de Suez, les sites de la ville et une promenade sur la corniche avant le retour à Gizeh en soirée. Idéal pour les voyageurs qui veulent une journée hors du Caire sans organiser leur transport.",
        },
        "trips/alexandria-day-trip": {
            "title": "Excursion d'une journée à Alexandrie",
            "description": "Une journée au départ de Zawelo vers Alexandrie : Bibliothèque d'Alexandrie, citadelle de Qaitbay et corniche. Envoyez votre demande, sans paiement aujourd'hui.",
            "intro": "Passez une journée au bord de la Méditerranée avec notre excursion à Alexandrie au départ de Zawelo : la Bibliothèque d'Alexandrie, la citadelle de Qaitbay et la corniche, avec du temps libre avant le retour à Gizeh. Nous organisons les horaires autour de votre séjour à l'hôtel.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Journée complète au Fayoum",
            "description": "Une journée complète au Fayoum au départ de Zawelo : lac Qaroun, Aïn Siliyin et village de Tunis. Envoyez votre demande, sans paiement aujourd'hui.",
            "intro": "Découvrez le Fayoum lors d'une journée complète au départ de Zawelo, avec le lac Qaroun, Aïn Siliyin et le village d'artisans de Tunis. Une journée calme loin de l'agitation du Caire, entre nature et culture, avec retour à Gizeh en soirée.",
        },
    },
    "de": {
        "privacy": {
            "description": "Zawelo Datenschutz: wir erheben nur Buchungsdaten, verkaufen sie nie und Sie können Auskunft, Berichtigung oder Löschung verlangen.",
            "paragraph": "In Zawelo erheben wir nur die Daten, die für die Bestätigung Ihres Aufenthalts und die Kontaktaufnahme nötig sind: Name, E-Mail, Telefon oder WhatsApp, Aufenthaltsdaten und hinzugefügte Ausflüge. Wir verwenden sie zur Verwaltung Ihrer Buchung und für Ihre Anfragen und verkaufen oder teilen sie nur zur Durchführung Ihrer Ausflüge. Den Newsletter können Sie jederzeit abbestellen und uns per E-Mail oder WhatsApp bitten, Ihre Daten einzusehen, zu berichtigen oder zu löschen.",
        },
        "terms": {
            "description": "Zawelo Buchungsbedingungen: Anfragen werden per E-Mail oder WhatsApp bestätigt, gezahlt wird im Hotel ohne Vorauszahlung.",
            "paragraph": "Das Absenden einer Buchungsanfrage auf dieser Website begründet noch keinen endgültigen Vertrag; sie bleibt eine Anfrage, bis unser Team sie per E-Mail oder WhatsApp mit einer Buchungsnummer bestätigt. Der angezeigte Preis ist der auf der Zimmerseite genannte Zimmerpreis, und die Zahlung erfolgt bei Ankunft oder Abreise im Hotel ohne Vorauszahlung online. Bitte melden Sie Änderungen der Ankunftszeit oder der Anzahl der Gäste vor Ihrer Reise; hinzugefügte Ausflüge bedürfen der Bestätigung ihres Ablaufs durch unser Team.",
        },
        "cancellation-policy": {
            "description": "Zawelo Stornobedingungen: vor der Ankunft über „Meine Buchung verwalten“ oder WhatsApp stornieren oder ändern, mit schriftlicher Bestätigung.",
            "paragraph": "Sie können Ihre Buchung vor der Ankunft über „Meine Buchung verwalten“ oder per WhatsApp stornieren oder ändern; wir bestätigen die Stornierung schriftlich. Da die Zahlung im Hotel erfolgt, gibt es keine Vorauszahlung zu erstatten, und die Buchung wird sofort aus unserem System entfernt. Hinzugefügte Ausflüge werden mit dem Aufenthalt storniert, sofern wir nichts anderes vereinbaren. Für eine Stornierung am Ankunftstag selbst kontaktieren Sie uns bitte direkt zur Klärung der Bedingungen.",
        },
        "account/login": {
            "description": "Melden Sie sich bei Ihrem Zawelo-Konto an, um Buchungen und Details Ihres Aufenthalts zu verfolgen.",
            "replace": {
                "Willkommen zurück! Melden Sie sich an, um Buchungen und Punkte zu sehen.": "Willkommen zurück! Melden Sie sich an, um Ihre Buchungen und Aufenthaltsdetails zu verfolgen.",
                "Neu hier? Konto erstellen": "Zum ersten Mal bei uns? Erstellen Sie ein Konto für schnellere Buchungen.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Tagesausflug nach Port Said",
            "description": "Ein Tagesausflug von Zawelo in Gizeh nach Port Said: Eingang des Suezkanals und Uferpromenade, Rückkehr am Abend. Jetzt anfragen, heute nichts zahlen.",
            "intro": "Starten Sie von Zawelo aus zu einem ganztägigen Ausflug nach Port Said am Mittelmeer: zum Eingang des Suezkanals und zu den Sehenswürdigkeiten der Stadt, mit einem Spaziergang entlang der Promenade vor der Rückkehr nach Gizeh am Abend. Ideal für Gäste, die einen Tag außerhalb Kairos verbringen möchten, ohne den Transport selbst zu organisieren.",
        },
        "trips/alexandria-day-trip": {
            "title": "Tagesausflug nach Alexandria",
            "description": "Ein Tagesausflug von Zawelo nach Alexandria: Bibliotheca Alexandrina, Qaitbay-Zitadelle und Corniche. Jetzt anfragen, heute nichts zahlen.",
            "intro": "Verbringen Sie einen Tag am Mittelmeer mit unserem Alexandria-Ausflug ab Zawelo: Bibliotheca Alexandrina, Qaitbay-Zitadelle und Corniche, mit Freizeit vor der Rückkehr nach Gizeh. Wir richten die Zeiten nach Ihrem Aufenthalt im Hotel aus.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Ganztägiges Erlebnis im Fayoum",
            "description": "Ein ganzer Tag im Fayoum ab Zawelo: Qarun-See, Ain Siliyin und Tunis-Dorf. Jetzt anfragen, heute nichts zahlen.",
            "intro": "Entdecken Sie das Fayoum auf einem ganztägigen Ausflug ab Zawelo mit dem Qarun-See, Ain Siliyin und dem Künstlerdorf Tunis. Ein ruhiger Tag abseits des Trubels von Kairo, der Natur und Kultur verbindet und Sie am Abend nach Gizeh zurückbringt.",
        },
    },
    "es": {
        "privacy": {
            "description": "Política de privacidad de Zawelo: solo recopilamos datos de reserva, nunca los vendemos y puede consultarlos, corregirlos o eliminarlos.",
            "paragraph": "En Zawelo solo recopilamos los datos necesarios para confirmar su estancia y contactarle: nombre, correo, teléfono o WhatsApp, fechas de estancia y excursiones añadidas. Los usamos para gestionar su reserva y responder a sus preguntas, y nunca los vendemos ni los compartimos salvo lo necesario para realizar sus excursiones. Puede darse de baja del boletín cuando quiera y pedirnos por correo o WhatsApp que consulte, corrija o elimine sus datos.",
        },
        "terms": {
            "description": "Términos de reserva de Zawelo: las solicitudes se confirman por correo o WhatsApp y se paga en el hotel, sin anticipo.",
            "paragraph": "Enviar una solicitud de reserva en este sitio no crea un contrato definitivo: sigue siendo una solicitud hasta que el equipo de Zawelo la confirme por correo o WhatsApp con un número de reserva. El precio mostrado es el de la habitación indicado en su página, y el pago se realiza en el hotel a la llegada o a la salida, sin anticipo online. Avísenos de cualquier cambio en la hora de llegada o en el número de huéspedes antes de venir; las excursiones añadidas dependen de la confirmación del horario por nuestro equipo.",
        },
        "cancellation-policy": {
            "description": "Política de cancelación de Zawelo: cancele o modifique antes de la llegada desde Gestionar mi reserva o WhatsApp, con confirmación por escrito.",
            "paragraph": "Puede cancelar o modificar su reserva antes de la llegada desde «Gestionar mi reserva» o por WhatsApp, y le confirmaremos la cancelación por escrito. Como el pago se realiza en el hotel, no hay anticipo que devolver, y la reserva se elimina de nuestro sistema de inmediato. Las excursiones añadidas se cancelan con la estancia salvo acuerdo en contrario. Para una cancelación el mismo día de llegada, contáctenos directamente para revisar las condiciones.",
        },
        "account/login": {
            "description": "Inicie sesión en su cuenta de Zawelo para seguir sus reservas y los detalles de su estancia.",
            "replace": {
                "¡Hola de nuevo! Entra para ver tus reservas y puntos.": "¡Hola de nuevo! Entra para seguir tus reservas y los detalles de tu estancia.",
                "¿Eres nuevo? Crear cuenta": "¿Es tu primera estancia? Crea una cuenta para reservar más rápido.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Excursión de un día a Puerto Saíd",
            "description": "Una excursión desde Zawelo en Guiza a Puerto Saíd: entrada del canal de Suez y paseo marítimo, con regreso por la tarde. Envíe su solicitud, sin pago hoy.",
            "intro": "Salga de Zawelo hacia Puerto Saíd, en el Mediterráneo, para visitar la entrada del canal de Suez y los lugares de la ciudad, con un paseo por el paseo marítimo antes de volver a Guiza por la tarde. Ideal para huéspedes que quieren un día fuera de El Cairo sin organizar el transporte.",
        },
        "trips/alexandria-day-trip": {
            "title": "Excursión de un día a Alejandría",
            "description": "Una excursión desde Zawelo a Alejandría: Biblioteca Alejandrina, ciudadela de Qaitbay y Corniche. Envíe su solicitud, sin pago hoy.",
            "intro": "Pase un día junto al Mediterráneo con nuestra excursión a Alejandría desde Zawelo: la Biblioteca Alejandrina, la ciudadela de Qaitbay y la Corniche, con tiempo libre antes de volver a Guiza. Organizamos los horarios según su estancia en el hotel.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Experiencia de un día completo en el Fayoum",
            "description": "Un día completo en el Fayoum desde Zawelo: lago Qarun, Ain Siliyin y pueblo de Tunis. Envíe su solicitud, sin pago hoy.",
            "intro": "Descubra el Fayoum en una excursión de día completo que sale de Zawelo, con el lago Qarun, Ain Siliyin y el pueblo artesanal de Tunis. Un día tranquilo lejos de las aglomeraciones de El Cairo, entre naturaleza y cultura, con regreso a Guiza por la tarde.",
        },
    },
    "it": {
        "privacy": {
            "description": "Informativa privacy di Zawelo: raccogliamo solo i dati di prenotazione, non li vendiamo e può consultarli, correggerli o cancellarli.",
            "paragraph": "A Zawelo raccogliamo solo i dati necessari per confermare il Suo soggiorno e contattarLa: nome, e-mail, telefono o WhatsApp, date del soggiorno ed escursioni aggiunte. Li usiamo per gestire la prenotazione e rispondere alle Sue domande e non li vendiamo né li condividiamo se non per organizzare le Sue escursioni. Può disiscriversi dalla newsletter in qualsiasi momento e chiederci via e-mail o WhatsApp di consultare, correggere o cancellare i Suoi dati.",
        },
        "terms": {
            "description": "Condizioni di prenotazione Zawelo: le richieste vengono confermate via e-mail o WhatsApp e si paga in hotel, senza acconto.",
            "paragraph": "L'invio di una richiesta di prenotazione su questo sito non crea un contratto definitivo: resta una richiesta finché il nostro team non La conferma via e-mail o WhatsApp con un numero di prenotazione. Il prezzo mostrato è quello della camera indicato nella sua pagina, e il pagamento avviene in hotel all'arrivo o alla partenza, senza acconto online. Ci segnali eventuali cambi dell'orario di arrivo o del numero di ospiti prima di venire; le escursioni aggiunte sono soggette alla conferma degli orari da parte del nostro team.",
        },
        "cancellation-policy": {
            "description": "Politica di cancellazione Zawelo: cancelli o modifichi prima dell'arrivo da Gestisci la mia prenotazione o WhatsApp, con conferma scritta.",
            "paragraph": "Può cancellare o modificare la prenotazione prima dell'arrivo da «Gestisci la mia prenotazione» o su WhatsApp, e Le confermeremo la cancellazione per iscritto. Poiché il pagamento avviene in hotel, non c'è alcun acconto da rimborsare, e la prenotazione viene rimossa subito dal nostro sistema. Le escursioni aggiunte vengono cancellate con il soggiorno salvo diverso accordo. Per una cancellazione il giorno stesso dell'arrivo, ci contatti direttamente per verificare le condizioni.",
        },
        "account/login": {
            "description": "Acceda al Suo account Zawelo per seguire le prenotazioni e i dettagli del Suo soggiorno.",
            "replace": {
                "Bentornato! Accedi per vedere prenotazioni e punti.": "Bentornato! Accedi per seguire le tue prenotazioni e i dettagli del soggiorno.",
                "Sei nuovo? Crea account": "È il Suo primo soggiorno? Crei un account per prenotare più velocemente.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Escursione giornaliera a Port Said",
            "description": "Un'escursione da Zawelo a Giza verso Port Said: ingresso del canale di Suez e lungomare, rientro la sera. Invi la richiesta, senza pagamento oggi.",
            "intro": "Parta da Zawelo per una giornata a Port Said sul Mediterraneo, visitando l'ingresso del canale di Suez e i luoghi della città, con una passeggiata sul lungomare prima del rientro a Giza la sera. Ideale per gli ospiti che vogliono una giornata fuori dal Cairo senza organizzare il trasporto.",
        },
        "trips/alexandria-day-trip": {
            "title": "Escursione giornaliera ad Alessandria",
            "description": "Un'escursione da Zawelo ad Alessandria: Biblioteca Alessandrina, fortezza di Qaitbay e Corniche. Invi la richiesta, senza pagamento oggi.",
            "intro": "Trascorra una giornata sul Mediterraneo con la nostra escursione ad Alessandria da Zawelo: Biblioteca Alessandrina, fortezza di Qaitbay e Corniche, con tempo libero prima del rientro a Giza. Organizziamo gli orari in base al Suo soggiorno in hotel.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Esperienza di una giornata al Fayoum",
            "description": "Una giornata al Fayoum da Zawelo: lago Qarun, Ain Siliyin e villaggio di Tunis. Invi la richiesta, senza pagamento oggi.",
            "intro": "Scopra il Fayoum in una giornata che parte da Zawelo, con il lago Qarun, Ain Siliyin e il villaggio artigiano di Tunis. Una giornata tranquilla lontana dal caos del Cairo, tra natura e cultura, con rientro a Giza la sera.",
        },
    },
    "ru": {
        "privacy": {
            "description": "Политика конфиденциальности Zawelo: мы собираем только данные бронирования, не продаём их и по вашему запросу изменим или удалим.",
            "paragraph": "В Zawelo мы собираем только сведения, необходимые для подтверждения проживания и связи с вами: имя, электронную почту, телефон или WhatsApp, даты проживания и добавленные экскурсии. Мы используем их для управления бронированием и ответов на вопросы и никогда не продаём их, за исключением организации ваших поездок. Вы можете в любой момент отписаться от рассылки и попросить нас по электронной почте или в WhatsApp просмотреть, исправить или удалить свои данные.",
        },
        "terms": {
            "description": "Условия бронирования Zawelo: заявки подтверждаются по электронной почте или в WhatsApp, оплата производится в отеле без предоплаты.",
            "paragraph": "Отправка заявки на этом сайте не является окончательным договором: она остаётся заявкой, пока команда Zawelo не подтвердит её по электронной почте или в WhatsApp с номером бронирования. Указанная цена — это стоимость номера со страницы номера, а оплата производится в отеле по прибытии или при выезде без предоплаты онлайн. Сообщите нам об изменении времени прибытия или числа гостей до поездки; добавленные экскурсии требуют подтверждения расписания нашей командой.",
        },
        "cancellation-policy": {
            "description": "Правила отмены Zawelo: отмените или измените бронь до прибытия через «Управление бронированием» или в WhatsApp, с письменным подтверждением.",
            "paragraph": "Вы можете отменить или изменить бронирование до прибытия через раздел «Управление бронированием» или в WhatsApp, и мы письменно подтвердим отмену. Поскольку оплата производится в отеле, предоплаты к возврату нет, и бронь сразу удаляется из нашей системы. Добавленные экскурсии отменяются вместе с проживанием, если мы не согласовали иное. При отмене в день прибытия свяжитесь с нами напрямую для уточнения условий.",
        },
        "account/login": {
            "description": "Войдите в аккаунт Zawelo, чтобы следить за бронированиями и деталями своего проживания.",
            "replace": {
                "С возвращением! Войдите, чтобы увидеть брони и баллы.": "С возвращением! Войдите, чтобы следить за бронированиями и деталями проживания.",
                "Впервые у нас? Создать аккаунт": "Впервые у нас? Создайте аккаунт для быстрого бронирования.",
            },
        },
        "trips/port-said-day-trip": {
            "title": "Однодневная поездка в Порт-Саид",
            "description": "Поездка из Zawelo в Гизе в Порт-Саид: вход в Суэцкий канал и набережная, возвращение вечером. Отправьте заявку без оплаты сегодня.",
            "intro": "Отправляйтесь из Zawelo на целый день в Порт-Саид на Средиземном море: к входу в Суэцкий канал и достопримечательностям города, с прогулкой по набережной перед возвращением в Гизу вечером. Идеально для гостей, которые хотят день вне Каира без организации транспорта.",
        },
        "trips/alexandria-day-trip": {
            "title": "Однодневная поездка в Александрию",
            "description": "Поездка из Zawelo в Александрию: Александрийская библиотека, цитадель Кайтбея и Корниш. Отправьте заявку без оплаты сегодня.",
            "intro": "Проведите день у Средиземного моря с нашей поездкой в Александрию из Zawelo: Александрийская библиотека, цитадель Кайтбея и Корниш со свободным временем перед возвращением в Гизу. Мы подстроим расписание под ваше проживание в отеле.",
        },
        "trips/fayoum-full-day-experience": {
            "title": "Однодневная поездка в Файюм",
            "description": "Целый день в Файюме из Zawelo: озеро Карун, Айн-Сильин и деревня Тунис. Отправьте заявку без оплаты сегодня.",
            "intro": "Откройте Файюм за один день из Zawelo: озеро Карун, Айн-Сильин и ремесленную деревню Тунис. Спокойный день вдали от суеты Каира, соединяющий природу и культуру, с возвращением в Гизу вечером.",
        },
    },
    "zh": {
        "privacy": {
            "description": "Zawelo 隐私政策：我们只收集预订所需信息，绝不出售，您可要求查看、更正或删除。",
            "paragraph": "在 Zawelo，我们只收集确认入住和联系您所需的信息：姓名、电子邮箱、电话或 WhatsApp、入住日期以及您添加的行程。这些信息仅用于管理您的预订和回复您的询问，除安排行程所需外，我们不会出售或分享。您可随时退订电子通讯，并通过邮件或 WhatsApp 要求查看、更正或删除您的资料。",
        },
        "terms": {
            "description": "Zawelo 预订条款：申请须经邮件或 WhatsApp 确认，房费到店支付，无需预付。",
            "paragraph": "在本网站提交预订申请并不构成最终合同；在 Zawelo 团队通过邮件或 WhatsApp 附上预订编号确认之前，申请仍处于待确认状态。所示价格为房型页面标明的房价，房费在到店或离店时于酒店支付，无需在线预付。到店前请告知抵达时间或入住人数的任何变化；所加行程须经我方确认时间后方可成行。",
        },
        "cancellation-policy": {
            "description": "Zawelo 取消政策：抵达前可通过「管理我的预订」或 WhatsApp 取消或修改，并会获得书面确认。",
            "paragraph": "您可以在抵达前通过「管理我的预订」或 WhatsApp 取消或修改预订，我们会书面确认取消。由于房费到店支付，因此没有预付款需要退还，预订会立即从系统中移除。所加行程将随住宿一并取消，除非我们另有约定。如在抵达当天取消，请直接联系我们商议条件。",
        },
        "account/login": {
            "description": "登录 Zawelo 账户，随时查看您的预订和入住详情。",
            "replace": {
                "欢迎回来！登录查看您的预订和积分。": "欢迎回来！登录查看您的预订和入住详情。",
                "第一次来？ 创建账户": "首次入住？创建账户可更快预订。",
            },
        },
        "trips/port-said-day-trip": {
            "title": "塞得港一日游",
            "description": "从吉萨 Zawelo 出发前往塞得港一日游：苏伊士运河入口与海滨大道，傍晚返回。现在提交申请，今日无需付款。",
            "intro": "从 Zawelo 出发，在地中海沿岸的塞得港度过一整天，参观苏伊士运河入口和城市地标，并在海滨大道散步后于傍晚返回吉萨。适合希望在开罗以外度过一天、又不想自行安排交通的住客。",
        },
        "trips/alexandria-day-trip": {
            "title": "亚历山大一日游",
            "description": "从 Zawelo 出发前往亚历山大一日游：亚历山大图书馆、盖特贝城堡与海滨大道。现在提交申请，今日无需付款。",
            "intro": "与 Zawelo 的亚历山大行程一起在地中海边度过一天：亚历山大图书馆、盖特贝城堡和海滨大道，返程前还有自由活动时间。我们会按照您在酒店的入住时间安排行程。",
        },
        "trips/fayoum-full-day-experience": {
            "title": "法尤姆全日体验",
            "description": "从 Zawelo 出发的法尤姆全日游：卡伦湖、艾因西利因和图尼斯村。现在提交申请，今日无需付款。",
            "intro": "从 Zawelo 出发，用一整天探索法尤姆：卡伦湖、艾因西利因和手工艺村庄图尼斯。远离开罗喧嚣的宁静一天，兼具自然与人文，傍晚返回吉萨。",
        },
    },
}


def description_for(locale, key, current):
    entry = PAGE_COPY.get(locale, {}).get(key)
    return entry.get("description", current) if entry else current


def title_for(locale, key, current):
    entry = PAGE_COPY.get(locale, {}).get(key)
    title = entry.get("title") if entry else None
    if not title:
        return current
    brand = "زاولو" if locale == "ar" else "Zawelo"
    return title if brand in title else f"{title} — {brand}"


def apply_body(body, locale, key):
    # The reference uses GK- for booking references; Zawelo uses ZW-.
    body = body.replace("GK-", "ZW-")
    entry = PAGE_COPY.get(locale, {}).get(key)
    if not entry:
        return body

    # Policy pages: one prose block in the reference. Keep the DOM identical.
    if key in POLICY_KEYS and "paragraph" in entry:
        paragraph = html.escape(entry["paragraph"], quote=False)
        body = re.sub(
            r'(<div class="prose-block"><p>).*?(</p></div>)',
            lambda m: m.group(1) + paragraph + m.group(2),
            body,
            count=1,
            flags=re.S,
        )

    for old, new in entry.get("replace", {}).items():
        body = body.replace(old, new)

    # The three untranslated trips: localise the hero headline and add a short
    # intro inside the existing "About this trip" block, reusing .prose styles.
    if key in TRIP_KEYS and "intro" in entry:
        body = re.sub(
            r'(<h1\b[^>]*>)[^<]*(</h1>)',
            lambda m: m.group(1) + html.escape(entry["title"], quote=False) + m.group(2),
            body,
            count=1,
        )
        intro = (
            '<div class="prose rv"><div class="prose-block"><p>'
            + html.escape(entry["intro"], quote=False)
            + "</p></div></div>"
        )
        body = re.sub(
            r'(<div class="d-block">\s*<h2\b[^>]*>.*?</h2>)',
            lambda m: m.group(1) + intro,
            body,
            count=1,
            flags=re.S,
        )
    return body
