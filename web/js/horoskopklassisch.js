// Klassische Deutungen zum Vergleich, stark gekürzt und übersetzt aus zwei gemeinfreien Büchern:
//   LEO      Alan Leo (1860–1917), The Key to Your Own Nativity, Ausgabe von 1920
//   HEINDEL  Max Heindel (1865–1919) und Augusta Foss Heindel (1865–1949), The Message of the Stars, 1918 (Rosenkreuzer)
// Leo redet den Leser an, Heindel spricht über „die Person“; das ist beibehalten. Weggelassen sind Aussagen über Krankheit, Tod,
// Straftaten und Sexualleben. Viele Einträge gelten in den Büchern nur für „gut gestellte“ Planeten; das prüft die Seite nicht.
// Eine leere Zeile heißt: In der Abschrift fehlt die Stelle, oder das Buch behandelt sie nicht. Erfunden ist nichts.
const zeilen = (text) => text.trim().split("\n").map((z) => z.trim().replace(/^-$/, ""));

// Zeichen von Widder bis Fische, Häuser von 1 bis 12
export const HEINDEL = {
  zeichen: {
    sonne: zeilen(`Mächtigste Stellung der Sonne: außergewöhnliche Lebenskraft und Energie.
      Günstig für die Finanzen, aber mit Hang zur Verschwendung, besonders bei Kleidung. Zeigt gern, was sie kann. Kräftige, angenehme Stimme.
      Heller Kopf, begünstigt Schreiben und Reisen. Umgänglich und beliebt.
      Harmlos, meidet Streit und ist daheim angenehm, solange sie nicht zu schwer arbeiten soll. Erfolg erst in späteren Jahren.
      Herrschernatur mit Selbstbeherrschung, Ehrgefühl und Redlichkeit. Tiefe, dauerhafte Zuneigung, ebenso starke Abneigungen.
      Geschickter Vermittler, der sofort sieht, was ihm nützt. Freundlich zu Kunden, herrisch gegen Untergebene.
      Dem Ehepartner so ergeben, dass alle anderen verblassen.
      Schroff und brüsk, überfährt, was im Weg steht, und weiß es besser als alle anderen.
      Hohe Ideale. Will aufsteigen, indem sie andere hebt. Wohltätig, beliebt, eine Seele von Ehre.
      Steigt durch das Wohlwollen Höhergestellter auf. Sorgfältig, klug, treu und ehrlich.
      Erfasst das Wesen der Dinge intuitiv. Zieht zu neuen Lehren, Heilweisen und Forschung.
      Zurückhaltend. Erfolg abseits der Öffentlichkeit, Neigung zum Übersinnlichen.`),
    mond: zeilen(`Sehr unabhängig, will den eigenen Weg gehen und verträgt keine Einmischung. Ehrgeizig, unerschrocken, wenig Voraussicht.
      Der Mond ist hier sehr stark: sanft, selbstsicher und entschlossen.
      Wach, belesen und einfallsreich, aber rastlos. Gut für die Zeitung.
      Freundlich, gesellig, mitfühlend, aber träge. Lässt sich treiben, bis die Not die Peitsche schwingt.
      Stark, selbstsicher, organisiert gern und führt den eigenen Kreis. Ehrenhaft und beliebt.
      Gutes Gedächtnis, Freude am Lernen, Ehrgeiz. Lieblingsfach Chemie.
      Gewinnt leicht Freunde: freundlich, optimistisch, gesellig. Gutes Urteil, Sinn für Kunst und Musik.
      Mutig, unabhängig, schroff im Ton. Lässt sich nicht drohen, aber durch Güte gewinnen.
      Munter und beweglich, liebt Reisen in fremde Länder, Pferde und Hunde.
      Hilfe von Höhergestellten. Zu schüchtern, sich vorzudrängen, und empfindlich gegen Kränkungen.
      Lebhafte, fast greifbare Vorstellungskraft und starke Intuition.
      Empfänglich und fantasievoll, aber träge und voll Selbstmitleid. Träumt lieber, als zu handeln.`),
    merkur: zeilen(`Streitlustig und schlagfertig, übertreibt gern.
      Entscheidet langsam und ist dann kaum umzustimmen. Verlässliches Urteil, verschwiegen.
      Liebt Wechsel und Reisen. Fast alles Neue zieht an.
      Klarer Verstand, gutes Gedächtnis, passt sich überall an. Liebt Lob und Schmeichelei.
      Starker, ausdauernder Geist mit hohen Zielen. Offen, aufbrausend, warmherzig.
      Merkur auf dem Höhepunkt: klar, logisch, wissenschaftlich, sprachbegabt. Schaut, bevor sie springt.
      Weiter, ausgewogener Geist mit Liebe zu Kunst und Musik. Erfolg als Redner.
      Scharfer Verstand, spitze Zunge, starrköpfig. Findet auch dort einen Weg, wo andere aufgeben.
      Edler, philosophischer Geist, der sich das Denken nicht vorschreiben lässt.
      Kritisch, durchdringend, etwas misstrauisch. Vorzügliche Detektive.
      Originell, unabhängig, freiheitsliebend. Kleidet sich, wie sie will, nicht nach der Mode.
      Vermutet etwas und hat verblüffend oft recht. Mehr Fantasie als Intuition.`),
    venus: zeilen(`Feurig in der Zuneigung, beliebt, oft vorschnell verheiratet. Diese Liebe hält nicht. Großzügig bis zur Verschwendung.
      Glänzende Stellung, günstig für selbst verdientes Geld.
      Findet mit Leichtigkeit Worte, die wie Musik klingen.
      Reiche Fantasie, Neigung zu Andacht und unsichtbaren Welten.
      Überaus zärtlich: kein liebevolleres Zeichen im ganzen Tierkreis.
      Tiefes Mitgefühl mit Kranken. Gute Pflegekräfte, Chemiker und Ernährungsberater.
      Glückliche Ehe oder Partnerschaft, musikalisch und künstlerisch begabt, öffentlich beliebt.
      Gilt als schlechteste Stellung der Venus, weil sich Liebe hier mit der Leidenschaft des Mars mischt.
      Freundlich, optimistisch, großherzig. Liebe zu Gott oder zu den Menschen.
      Gesellschaftlicher Erfolg, aber ein leichter Zug zur Schwermut. Die Gunst anderer ist nie sicher.
      Unabhängig und eigenwillig, hält sich in der Liebe an keine Konventionen.
      Starkes Gefühlsleben, gedämpft durch einen Hauch von Kummer.`),
    mars: zeilen(`Tatkräftig, begeistert, ungeduldig. Versucht das Unmögliche und hat oft allein durch Kühnheit Erfolg.
      Gute Verdienstkraft, großzügig mit Geld. Kommt durch stille Beharrlichkeit immer ans Ziel.
      Scharfer, wacher Verstand. Redet nicht um den heißen Brei und misst sich gern im Streitgespräch.
      Kühn, unabhängig, zugleich häuslich und fleißig. Guter Versorger.
      Fleißig, ehrlich, furchtlos. Geeignet für Vertrauensposten, liebt Sport und Vergnügen.
      Ehrgeizig, schnell von Begriff, wissenschaftlich und geschäftstüchtig.
      Feurig und liebevoll, heiratet früh. Begeistert für Kunst und Schönheit, beliebt.
      Scharf und kraftvoll, plump im Umgang. Anfangs unbeliebt, bis man merkt, dass sie kein Unmensch ist.
      Debattiert gern über Recht, Philosophie und Religion. Offen, begeistert, ehrgeizig.
      Unbezähmbarer Mut und schier endlose Energie, dazu Geduld: überwindet jedes Hindernis.
      Schlagfertig, originell, unternehmend. Technisch begabt, besonders in der Elektrotechnik.
      Begabt als Detektiv, Aufseher oder Chirurg, also mit Einfluss im Verborgenen.`),
    jupiter: zeilen(`Hochgestimmt, tatkräftig, ein echter Pionier. Aufrichtig, beliebt, liebt Sport im Freien.
      Überaus freundlich, tiefe Liebe zu den Nächsten. Zieht Wohlstand an und gibt gern.
      Schriftstellerisch und erfinderisch begabt, liebt Mathematik. Reisen bringen Freude und Gewinn.
      Freundlich und höflich, im Frieden mit aller Welt. Träumt von Utopien. Wirkt erst ab der Lebensmitte.
      Wahrhaft edel: Güte und Mut, Barmherzigkeit und Gerechtigkeit. Führt, folgt aber ungern.
      Vorsichtig und sachlich, trennt Schein und Sein fast unfehlbar.
      Freundlich, gewissenhaft, gesellig. Liebt Kunst und Musik, hat Erfolg in Geschäft und Öffentlichkeit.
      Feurig, selbstsicher, einfallsreich. Erfolg im praktischen Alltag und eine große Familie.
      Glück und Erfolg. Menschlich, weitherzig, steigt in die Spitze auf.
      Ehrgeizig, beherrscht, will Autorität und übt sie klug aus. Sparsam, verabscheut Verschwendung.
      Menschlich, optimistisch, originell. Findet Freunde, die beim Verwirklichen der Wünsche helfen.
      Mitfühlend und gastfreundlich, ein Engel für alle, die leiden.`),
    saturn: zeilen(`Schwache Stellung. Immerhin etwas Haltung, Takt, Fleiß und Ausdauer.
      Spricht langsam, aber was sie sagt, hat Gewicht. Still, beharrlich, bewahrt Geheimnisse.
      Tiefer, geordneter, wissenschaftlicher Geist. Liebe zur Mathematik.
      Schwache Stellung. Verlässliches Urteil über Häuser und Land, sparsam, ruhiger Lebensabend.
      Gunst von oben, Erfolg in öffentlichen Ämtern, die Takt und Ordnung verlangen.
      Fleißiger, tiefer Geist, leitet andere gut. Sparsam und genügsam.
      Saturn ist hier sehr stark: öffentliche Achtung und Anerkennung.
      Seltene technische Begabung, einfallsreich in schwierigster Lage, geduldig und mutig.
      Wohltätig, will die Menschheit durch Selbsthilfe und gerechte Gesetze heben.
      Ehrlichkeit wie ein Fels. Kommt trotz aller Hindernisse zu großem Erfolg.
      Menschlich, freundlich, spricht deutlich und bedächtig. Freunde unter Älteren und Gebildeten.
      Erfolg in einem stillen Leben, etwa im Labor. Ein echter Stubenhocker.`),
    uranus: zeilen(`Originell, unabhängig, technisch findig, aber schroff. Bleibt selten lange an einem Ort.
      Sehr intuitiv, aber eigensinnig. Weder Zureden noch Drohen ändert einen Entschluss.
      Originell und vielseitig, für alles Neue zu haben, von der Elektrizität bis zur Luftfahrt.
      Feinfühlig für übersinnliche Schwingungen.
      Entschlossen und rebellisch, starke Vorlieben und Abneigungen. Schafft sich leicht Gegner.
      Scharfer, wissenschaftlicher Geist und guter Geschäftssinn.
      Ungewöhnliche künstlerische Begabung, anziehend, lebhafte Fantasie.
      Starker Wille, der sich durchsetzt. Scharfsinnig, verschwiegen, konzentriert.
      Starke Intuition, Träume und Visionen, ungewöhnlicher Glaube.
      Ehrgeizig, ernst, pflichtbewusst, mit eigenen Geschäftsideen.
      Uranus in Bestform: Intuition, Originalität und echte Hilfsbereitschaft.
      Liebe zum Okkulten und Freunde, die sie teilen.`),
    neptun: zeilen(`Religiöse Begeisterung, nicht immer die übliche. Drängt in die vorderste Reihe.
      Freundlich, liebt Natur, Musik und die Freuden des Lebens.
      Ungewöhnliche geistige Fähigkeiten, prophetisch und inspiriert.
      Intuitiv, mitfühlend, liebenswert. Überall gern gesehen.
      Großzügig und warmherzig, liebt Kunst, begabt als Lehrer.
      Besonders feine geistige Fähigkeiten.
      Musikalisch, poetisch, künstlerisch.
      Will den Geheimnissen der Natur auf den Grund gehen. Energisch und inspiriert.
      Andächtig, mit Träumen und Visionen. Reist gern.
      Ernst und besonnen, weitblickende Geschäftsleute.
      Will die ganze Welt von allen Übeln befreien und ist der Zeit meist zu weit voraus.
      Mystisch, mitfühlend, unaufdringlich und beliebt.`),
  },
  haus: {
    sonne: zeilen(`Fröhlich, ehrgeizig, mutig. Führt gern und achtet sehr auf den eigenen Ruf.
      Gönner sorgen für ein gutes Auskommen, aber das Geld sitzt locker.
      Heller, neugieriger, wissenschaftlicher Kopf. Gut für Schriftsteller und Reisen.
      Der größte Teil des Lebens ist ein Kampf bergauf, der Lebensabend dafür sonnig.
      Beliebt, viel Lebensfreude, Erfolg als Lehrer oder Verleger.
      Tüchtig als Angestellter.
      Findet einen Partner mit hohem Ehrgefühl, in der Ehe wie im Geschäft.
      Anerkennung kommt oft spät.
      Hohe Ideale, tolerant. Gute Staatsleute, Juristen und Geistliche.
      Eines der sichersten Zeichen für Erfolg: Aufstieg, Vertrauensposten, öffentliche Ämter.
      Hoffnungen und Wünsche erfüllen sich, hilfreiche Freunde.
      Eine einsame Seele, die sich zurückzieht. Das erste Drittel des Lebens vergeht mit der Suche nach dem Platz.`),
    mond: zeilen(`Sehr rastlos, immer auf dem Sprung, unstillbare Wanderlust.
      Schwankende Finanzen.
      Sehr fantasievoll, liebt geistige Arbeit mit viel Abwechslung, etwa bei der Zeitung.
      Glückliches Zuhause, vor allem im Alter, und viele Umzüge.
      Wechselhaft in der Zuneigung, liebt Vergnügen und Glücksspiel.
      Fährt als Angestellter besser als mit eigenem Geschäft.
      Erfolg in Ehe, Partnerschaft und Öffentlichkeit.
      Gewinn durch Heirat und Erbschaft.
      Klarer, ernster Geist. Weite Reisen mit Freude und Gewinn, Träume und Visionen.
      Glück, Beliebtheit, Wohlstand. Steht in der Öffentlichkeit, besonders Frauen sind gewogen.
      Viele Freunde, vor allem Freundinnen.
      Erfolg bei Arbeit im Verborgenen, etwa in Krankenhäusern. Heimliche Liebschaften.`),
    merkur: zeilen(`Schlagfertig und scharfsinnig.
      Verdienst als Vermittler, Bote, Angestellter oder Schreiber.
      Heiterer, lernfreudiger Geist, redegewandt. Gutes Verhältnis zu den Geschwistern.
      Unruhiges Zuhause, zieht ständig um.
      Erfolg mit Bildung, Verlag oder Unterhaltung.
      Sehr ehrgeizig und deshalb leicht überarbeitet.
      Beliebt in literarischen und wissenschaftlichen Kreisen, guter Redner.
      Verdienst durch Schreiben oder Wissenschaft, wenn ein Partner dabei ist.
      Liebt Religion, Wissenschaft und Recht. Reist für Wissen bis ans Ende der Welt.
      Anpassungsfähig und einfallsreich. Erfolg als Redner, Verleger oder Schriftsteller.
      Viele kluge Bekannte, auf die wenig Verlass ist. Kritisch und spöttisch.
      Ein Geist, der Verborgenes ergründet.`),
    venus: zeilen(`Glückliche Kindheit, liebenswürdig, liebt Musik und Vergnügen. Eine Glücksstellung.
      Finanzieller Erfolg und hilfreiche Freunde, gibt aber mehr aus, als sie verdient.
      Fröhlich, sieht alles von der hellen Seite. Drückt sich gewandt aus, reist gern.
      Glückliches Zuhause, besonders im Alter. Eine Erbschaft.
      Sehr zärtlich, mehrere Liebschaften, die glatt verlaufen.
      Treue Mitarbeiter, beliebt bei Vorgesetzten und Kollegen.
      Eines der sichersten Zeichen für häusliches Glück. Heiratet früh, danach wächst der Wohlstand.
      Gewinn durch Heirat, Partnerschaft oder Erbschaft.
      Überaus freundlich, mitfühlend und hilfsbereit, geschätzt in wohltätiger Arbeit.
      Allgemeiner Erfolg, sehr beliebt, gesellschaftlicher Aufstieg durch Heirat.
      Scharen von Freunden, die gern helfen.
      Gewinn durch Arbeit im Stillen, in Krankenhaus oder Labor.`),
    mars: zeilen(`Energie, Ehrgeiz, Mut und Selbstvertrauen. Unternehmend und praktisch.
      Großzügig mit Geld, glänzende Verdienstkraft, Erfolg mit Eisen, Feuer und Maschinen.
      Scharfer Verstand, streitlustig, erfinderisch.
      Sorgt mit Nachdruck fürs eigene Nest und fürs Alter.
      Feurig in der Liebe, liebt Sport.
      Schneller, tatkräftiger Arbeiter. Steigt als Angestellter auf, soll sich aber nicht selbständig machen.
      Tüchtiger, starker Ehepartner, der bestimmen will, aber freundlich.
      Geldvorteile durch den Ehepartner oder eine Erbschaft.
      Fortschrittlich und weitherzig, begeisterter Streiter für eine Sache.
      Eines der besten Zeichen für Erfolg: unerschöpfliche Energie, kommt nach oben.
      Führt den eigenen Freundeskreis an, sportliche Freunde.
      Vorteile durch leitende Arbeit in Einrichtungen oder als Ermittler.`),
    jupiter: zeilen(`Glück im Leben. Gutmütig, herzlich, aufrichtig, gern unterwegs.
      Großer finanzieller Wohlstand.
      Sieht immer den Silberstreif und vergisst die Wolke. Gute Bildung.
      Glückliches Zuhause. Am Geburtsort geht es besser als anderswo.
      Beliebt, gute Freunde, gesellig. Erfolg in Bildung und Verlag.
      Treue Mitarbeiter und allgemeine Achtung bei der Arbeit.
      Edler, großherziger Ehepartner, der Glück und Ansehen bringt.
      Gewinn durch Heirat, Partner oder Erbschaft.
      Friedlich, edel, tolerant. Angesehene Ämter.
      Eines der besten Zeichen für ein erfolgreiches, tugendhaftes Leben mit Wohlstand und Ehre.
      Wohlhabende, einflussreiche Freunde, auf die Verlass ist.
      Erfolg bei Arbeit in der Stille.`),
    saturn: zeilen(`Nach schwerem Start sicherer Erfolg durch Geduld. Wird nie müde, gibt nie auf.
      Geld durch Erbschaft, Sparsamkeit und vorsichtige Anlagen.
      Ernster, gründlicher Geist mit Takt und Ehrlichkeit.
      Gewinn durch Erbschaft, Häuser und Land. Der Erfolg wächst mit dem Alter.
      Gut für Geschäfte mit Häusern und Land, Aussicht auf ein öffentliches Amt.
      Führt Mitarbeiter still und bestimmt, sie folgen sofort.
      Treuer, taktvoller, sparsamer Ehepartner.
      Gewinn durch Heirat oder Erbschaft, die gut verwaltet werden.
      Tiefer, ernster Geist. Ideal für Richter, Rektoren und Geistliche.
      Der Selfmademan: aufgestiegen durch Geduld, Weitblick und Ehrlichkeit.
      Alte und wohlhabende Freunde, die nützlich werden.
      Ein zurückgezogenes Leben abseits der Öffentlichkeit.`),
    uranus: zeilen(`Sehr eigenartig. Tut mit Vergnügen genau das, was sich nicht gehört.
      Unruhige Finanzen, plötzliche Verluste und Gewinne.
      Starke Intuition und übersinnliche Neigungen.
      Soll den Geburtsort so bald wie möglich verlassen, dort wird es nichts.
      Sehr unkonventionelle Ansichten über die Liebe.
      -
      Romantische, plötzliche oder unüberlegte Heirat, oft mit jemandem, an den man nie gedacht hätte.
      -
      Fortschrittlich, erfinderisch, manchmal genial. Gilt trotzdem als Sonderling.
      Verachtet Konventionen und gilt als schwarzes Schaf. Opfert alles für die Freiheit.
      Seltsame Freundschaften mit schöpferischen, erfinderischen Leuten.
      Entfremdung von Familie und Heimat.`),
    neptun: zeilen(`Besonders feinfühlig für die Schwingungen der Natur.
      Gewinn durch alles, was mit Wasser oder Mystik zu tun hat.
      Inspiriert im Schreiben und Reden, hohe Ideale.
      Geistige Stimmung im Haus, ungewöhnliche Beziehungen.
      Glückliche Werbung um einen geistig hochstehenden Menschen.
      Verborgene übersinnliche Fähigkeiten.
      Ehe mit einem inspirierten Menschen, eine echte Seelengemeinschaft.
      Gewinn durch den Ehepartner, auf seltsamem Weg.
      Seltsame Visionen und Ahnungen, lohnende lange Reisen.
      Hohes Streben. Kann in einer mystischen Gesellschaft oder der Forschung zu Ehren kommen.
      Zieht Gleichgesinnte an, die beim Verwirklichen der Wünsche helfen.
      Erfolg mit Forschung im Verborgenen.`),
  },
  // Konjunktion, günstig (Sextil, Trigon), schwierig (Quadrat, Opposition)
  aspekte: {
    "sonne-mond": ["Das Zeichen, in dem beide stehen, prägt die Person so stark, dass selbst Astrologen es für den Aszendenten halten.", "Erfolg im Leben, gute Finanzen, schönes Zuhause, treue Freunde. Aufstieg aus eigener Kraft.", "Schwankend und unstet, stürzt sich hinein und hält nicht durch. Deshalb Fehlschläge, besonders bei Vorgesetzten."],
    "sonne-merkur": ["Gut für Gedächtnis und Verstand, außer Merkur steht näher als 3° an der Sonne: Dann ist er „verbrannt“.", "", ""],
    "sonne-venus": ["Liebe zu Musik, Kunst und Dichtung. Beliebt, gewandt im Umgang, viele Freunde.", "", ""],
    "sonne-mars": ["Ein Überschuss an Lebenskraft.", "Ein Überschuss an Lebenskraft.", "Viel Energie und Führungskraft, aber falsch genutzt: tollkühn, laut, prahlerisch, gegen jede Obrigkeit. Nicht nachtragend."],
    "sonne-jupiter": ["Ein sicheres Zeichen für Wohlstand und Glück.", "Ein sicheres Zeichen für Wohlstand und Glück.", "Liebt die guten Dinge des Lebens zu sehr. Bequem und selbstsüchtig."],
    "sonne-saturn": ["Trotz sorgfältiger Planung immer wieder Verzögerungen und Hindernisse. Viel Erfahrung, wenig Erfolg.", "Weitblick, Ordnung und Durchhaltekraft bis zum Ziel. Ehrenhaft, freundlich und rücksichtsvoll.", "Trotz sorgfältiger Planung immer wieder Verzögerungen und Hindernisse. Gut für die Seele, schlecht für den Erfolg."],
    "sonne-uranus": ["Sehr nervös und angespannt, Gefühle ohne Zügel.", "Intuitiv, originell, erfinderisch. Gilt als Sonderling, aber keiner, der stört.", "Sehr nervös und angespannt, Gefühle ohne Zügel."],
    "sonne-neptun": ["Kontakt zur unsichtbaren Welt, aber zu den unerwünschten Bewohnern.", "Geistige Fähigkeiten. Viele hören die Harmonie der Sphären, manche werden inspirierte Musiker.", "Kontakt zur unsichtbaren Welt, aber zu den unerwünschten Bewohnern."],
    "mond-merkur": ["Aufnahmefähig und mit gutem Gedächtnis. Erfolg beim Schreiben, im Büro oder auf Reisen.", "Aufnahmefähig und mit gutem Gedächtnis. Erfolg beim Schreiben, im Büro oder auf Reisen.", "Schlechtes Gedächtnis, unentschlossen, macht sich Sorgen. Unbeliebt und, wie man so sagt, ein Pechvogel."],
    "mond-venus": ["Für einen Mann ein gutes Zeichen für eine glückliche Ehe.", "Für einen Mann ein gutes Zeichen für eine glückliche Ehe.", "Für einen Mann ein Zeichen für Ärger in der Ehe."],
    "mond-mars": ["Sehr impulsiv. Kann gut oder schlecht sein, je nach Geschlecht und Lebensbereich.", "Zäh, mutig, ehrgeizig und einfallsreich. Entscheidet schnell, aber nicht überstürzt.", "Aufbrausend, handelt vorschnell und bereut es. Verträgt keine Regeln, stellt aber gern welche auf."],
    "mond-jupiter": ["Optimistisch, edel, großzügig. Durch Offenheit und Fairness überall beliebt.", "Optimistisch, edel, großzügig. Durch Offenheit und Fairness überall beliebt.", "Trübt das Urteil. Prunkt gern, lebt über die Verhältnisse und verliert durch gewagte Geschäfte."],
    "mond-saturn": ["Tieferer, konzentrierter Geist, aber mit düsteren Phasen.", "Selbstsicher, ernst, ordentlich, sparsam. Erfolg durch Takt. Verantwortungsvoll und geachtet.", "Ein Zeichen für Kummer: trübsinnig und voller Sorgen, dadurch Verzögerung und Enttäuschung."],
    "mond-uranus": ["Originell und intuitiv, unregelmäßige Liebschaften.", "Sehr originell und unabhängig, erfinderisch. Mit Elektrizität als Beruf erfolgreich.", "Reizbar, ein wandelndes Pulverfass. Überheblich, bleibt nirgends lange."],
    "mond-neptun": ["Starke übersinnliche Fähigkeiten.", "Größte Vorstellungskraft, prophetische Träume. Inspiriert, freundlich, mitfühlend.", "Feinfühlig, aber passiv und leicht zu beeinflussen. Soll keine Séancen besuchen."],
    "merkur-venus": ["Fröhlich, gutmütig, gesellig.", "Fröhlich, gutmütig, gesellig.", ""],
    "merkur-mars": ["Geistige Energie, Begeisterung und Geschick. Ob zum Guten, hängt von anderem ab.", "Scharf, findig, begeistert andere. Unermüdlich, aber kein Träumer: Nur Handfestes zählt.", "Schlagfertig, reizbar, handelt vor dem Denken. Übertreibt so selbstverständlich, wie sie atmet."],
    "merkur-jupiter": ["Heiter und optimistisch. Weiter Geist, verlässliches Urteil, nie vorschnell.", "Heiter und optimistisch. Weiter Geist, verlässliches Urteil, nie vorschnell.", "Schwankend, verpasst Gelegenheiten durch Aufschieben. Soll nicht reisen."],
    "merkur-saturn": ["Tiefe und Voraussicht, aber sie zeigt sich nicht so leicht.", "Ernst, tief, konzentriert. Geduldig und diplomatisch, auf Dauer unschlagbar.", "Verzögerungen und heimliche Gegner. Wird darüber bitter und spöttisch und zieht sich zurück."],
    "merkur-uranus": ["Wirkt je nach Stellung wie der günstige oder der schwierige Aspekt.", "Originell und eigenwillig, ungeduldig mit Mode und Tradition. Das Zeichen des Genies.", "Der echte Querkopf mit radikalen Ideen, der alles einreißen will und öffentlich poltert."],
    "merkur-neptun": ["Besonders begabt für das Okkulte.", "Besonders begabt für das Okkulte.", "Wirrer Geist, vergesslich, verträumt. Will berühmt werden und passt nirgends hinein."],
    "venus-mars": ["Freundlicher und höflicher, zugleich leidenschaftlicher.", "Ehrgeizig, abenteuerlustig, sehr zärtlich. Verdient glänzend, aber das Geld rinnt durch die Finger.", "Sinnlich und maßlos, viel zu großzügig."],
    "venus-jupiter": ["Eines der besten Zeichen für Erfolg: Wohlstand, Luxus, glückliche Ehe, Ansehen.", "Eines der besten Zeichen für Erfolg: Wohlstand, Luxus, glückliche Ehe, Ansehen.", "Liebt Luxus, kann ihn sich aber nicht leisten. Viel Fassade, wenig Geschäftssinn, Kummer in der Liebe."],
    "venus-saturn": ["Bringt die schlechten Seiten beider Planeten hervor, vor allem in Beziehungen.", "Treu, gerecht, taktvoll und ordentlich. Eigenschaften, die überall Erfolg bringen.", "Bringt die schlechten Seiten beider Planeten hervor, vor allem in Beziehungen."],
    "venus-uranus": ["Kann gut oder schlecht wirken, das hängt vom übrigen Horoskop ab.", "Geistig rege, sehr anziehend, Scharen von Freunden. Glückliche, oft plötzliche Ehe.", "Ärger durch die Liebe: überstürzte Verbindung, Streit, Verlust von Freunden, plötzliche Geldverluste."],
    "venus-neptun": ["Kann gut oder schlecht wirken.", "Inspirierte Musiker. Reiche Fantasie, tiefe Gefühle, platonische Bindungen.", "Kummer und Verlust durch Menschen, denen man vertraut. Soll jede Spekulation meiden."],
    "mars-jupiter": ["Verdient viel und gibt großzügig, urteilt aber vorschnell und ist wenig verlässlich.", "Begeistert und steckt andere an. Edel, aufrichtig, geradeheraus. Gut für die Finanzen.", "Das Zeichen des Spielers: handelt immer aus dem Augenblick."],
    "mars-saturn": ["Gilt als durch und durch schlechter Aspekt: selbstsüchtig, hart, aufbrausend, nachtragend.", "Tüchtig, entschlossen, ausdauernd. Schafft, was andere nicht schaffen.", "Gilt als durch und durch schlechter Aspekt: selbstsüchtig, hart, aufbrausend, nachtragend."],
    "mars-uranus": ["Sprunghaft und eigenwillig, aufbrausend, hört weder auf Vernunft noch auf Bitten.", "Tatkräftig und erfinderisch. Setzt Ideen auch unter schwierigen Umständen um.", "Sprunghaft und eigenwillig, aufbrausend, hört weder auf Vernunft noch auf Bitten."],
    "mars-neptun": ["Impulsiv, reizbar, streitbar, maßlos. Fanatisch im Glauben oder im Unglauben.", "Starke Gefühle, Neigung zu Okkultem und Mystik.", "Impulsiv, reizbar, streitbar, maßlos. Fanatisch im Glauben oder im Unglauben."],
    "jupiter-saturn": ["Wie der günstige Aspekt, nur schwächer.", "Starker Charakter, philosophischer Geist, gütig und gerecht. Ehre und Achtung.", "Schüchtern, schwankend, misstrauisch. Lässt sich treiben."],
    "jupiter-uranus": ["Wie der günstige Aspekt, nur weniger deutlich.", "Stark, unabhängig, erfinderisch. Führt zu Ende, was sie anfängt. Weitherzig.", "Impulsiv, schadet sich durch plötzliches Handeln. Verlust durch Spekulation, viele Wechsel."],
    "jupiter-neptun": ["Wie der günstige Aspekt, wenn beide gut stehen.", "Inspiriert und mystisch, bringt das Edelste beider Planeten hervor.", "Wenig Herrschaft über die Gefühle, empfänglich für unheimliche Einflüsse."],
    "saturn-uranus": ["Je nach Zeichen günstig oder schädlich.", "Gut für ein öffentliches Amt. Ehrgeizig, entschlossen, plant und ordnet. Die innere Stimme führt.", "Sehr aufbrausend, wie ein Blitz aus heiterem Himmel. Sieht alles aus einem eigenen Winkel."],
    "saturn-neptun": ["Wie der günstige Aspekt, wenn einer von beiden stark steht.", "Ehre, Selbstvertrauen und Entschlossenheit. Vor allem aber eine geistige Wirkung.", "Verlust durch Täuschung und Betrug."],
    "uranus-neptun": ["Je nach Stellung wie der günstige oder fast wie der schwierige Aspekt.", "Neigung zu Okkultem und Mystik, prophetische Träume.", "Heimliche Einflüsse schaden dem Ruf. Plötzliche Rückschläge im Geschäft."],
  },
};

export const LEO = {
  zeichen: {
    sonne: zeilen(`Du bist energisch, begeistert, manchmal unbesonnen. Unabhängig, großmütig und treu, ein geborener Pionier.
      Du bist beharrlich, praktisch, konservativ und zuweilen dickköpfig. Unter der Festigkeit schlägt ein warmes Herz.
      Du bist schlagfertig und geistig rege, aber unruhig. Lerne dich zu konzentrieren und vermeide Sorgen.
      Du hängst an Heim und Familie, bist scheu und zurückhaltend und liebst die Vergangenheit. Übertriebene Empfindlichkeit hält dich zurück.
      Du bist großzügig, warmherzig und willensstark. Ohne Zügel sind deine Wünsche impulsiv. Lebe in deiner höheren Natur.
      Du bist fleißig, praktisch, kritisch und vorsichtig, dabei empfindsam und still.
      Du bist gerecht, liebst Harmonie und Ordnung und urteilst leidenschaftslos.
      Du bist fest und stark, urteilst scharf und beherrschst dich. Gereizt kannst du scharf und spöttisch sein.
      Du bist intuitiv, hoffnungsvoll und glücklich, manchmal zu offen. Innerlich bist du religiös.
      Du bist ehrgeizig, fleißig, sparsam und klug und kannst Besitz erwerben. Du achtest das Alter.
      Du bist geduldig, treu und feinfühlig, freundlich und ausgeglichen. Du kennst die Menschen gut.
      Du bist vertrauensvoll und ehrlich, fühlst tief und willst Frieden. Etwas mehr Wille täte dir gut.`),
    mond: zeilen(`Du bist selbständig, scharfsinnig und willst führen. Ohne Zügel wirst du reizbar. Übe Toleranz.
      Du bist zurückhaltend, beharrlich und großzügig, hältst an alten Bräuchen fest und fühlst tief.
      Du liebst Bücher, bist rege und passt dich neuer Umgebung an. Vermeide Extreme.
      Du hängst an Heim und Familie, bist sehr empfindsam und lebhaft in der Vorstellung. Werde nicht wunderlich.
      Du bist edel im Ehrgeiz, warmherzig, ehrenhaft und offen. Treu, aber leicht entflammbar.
      Du lernst leicht, bist zuverlässig, still und umgänglich. In Geschäften bist du aufmerksam.
      Du bist fein, freundlich und höflich, liebst Kunst und Geselligkeit. Ungesehen zu bleiben behagt dir nicht.
      Du bist fest, entschlossen und kannst allein stehen. Achte darauf, andere nicht mit Worten zu verletzen.
      -
      -
      Du neigst zu Wissenschaft, Philosophie und Literatur und spürst, was in anderen vorgeht.
      Du bist zuweilen unschlüssig. Lass dich nicht entmutigen und meide Niedergeschlagenheit. Festigkeit ist gut für dich.`),
    merkur: zeilen(`Du bist schnell, erfinderisch und wach. Lerne Mäßigung und Ausdauer, dann ist dir Erfolg sicher.
      Du entscheidest langsam, dann aber unverrückbar. Geduldig, freundlich, mit gutem Gedächtnis.
      Du kannst schreiben und studieren, lernst aber auf Reisen mehr als aus Büchern.
      Du bist rege, wechselhaft, findig und neugierig. Übe dein Gedächtnis.
      Du bist geistig stark und bestimmt, dabei gutherzig. Du kannst andere leiten. Meide Überarbeitung.
      Du lernst leicht, hast ein sehr gutes Gedächtnis und bist praktisch, nimmst dir aber zu viel auf einmal vor.
      Du bist ausgewogen und beredt, gut im Vergleichen, aber ohne viel Lust auf harte Arbeit.
      Du bist schwer zu überzeugen, scharfsinnig und etwas spöttisch. Du liebst Geheimnisse und hast Takt.
      Du bist gerecht, geradeheraus und großzügig, liest und schreibst gern über Tiefes, aber mit wenig Ausdauer.
      Du bist fein, vorsichtig und diplomatisch und behältst Dinge für dich. Du steigst durch Ehrgeiz und Takt auf.
      Du hast einen starken, umfassenden Geist und feste Meinungen. Mit guter Bildung kannst du Großes leisten.
      Du spürst Dinge, ohne erklären zu können, woher. Du kannst reden, singen oder schreiben.`),
  },
  haus: {
    mond: zeilen(`-
      Deine Finanzen schwanken. Erfolg mit allem, was die Öffentlichkeit braucht, und durch Reisen.
      Du erlebst viele Abenteuer, stetigen Wechsel und Reisen. Ausdauer ist nicht deine Sache.
      Dein Leben wird gegen Ende bewegter als am Anfang. Viele Veränderungen, vermutlich eine Erbschaft.
      Du gewinnst durch Erfahrungen mit Vergnügen und Gefühl. Glück mit Schulen und Kindern.
      Unter der Führung eines Stärkeren geht es dir besser. Du wirst nicht voll gewürdigt und verpasst Gelegenheiten.
      -
      -
      -
      Du bist nur in herausragender Stellung ganz glücklich und wirst sicher aufsteigen. Hüte dich vor Gerede.
      Du hast viele Freunde, manche verlässlich, andere das Gegenteil. Gewinn durch Vereine.
      Viele geheime Angelegenheiten. Romantisches und Unheimliches fasziniert dich. Hüte dich vor falscher Anschuldigung.`),
    merkur: zeilen(`Du bist schlagfertig, scharf und begabt im Schreiben und Reden, mit etwas Übertreibung und Spott.
      Gewinn durch Briefe, Schreiben, Literatur und Kunst.
      Du bist lernfreudig und vielseitig und wechselst leicht das Thema.
      Viele Veränderungen, auch im Beruf und beim Wohnort. Reisen bringt dir mehr als Sesshaftigkeit.
      Du bist umgänglich, liebst Vergnügen, Kinder, Musik und Theater. Hüte dich vor Unbeständigkeit.
      Lerne und sorge dich nicht zu viel. Ruhm solltest du nicht suchen.
      Du beschäftigst dich viel mit Partnerschaft und mit anderen. Meide Zank, sonst gerätst du in Streitigkeiten.
      Du bist schwer umzustimmen, fragst nach Ursachen und neigst zur Mystik.
      Du hast einen glänzenden Kopf für Wissenschaft und Philosophie. Im Ausland geht es dir gut.
      Du bist ehrgeizig und etwas rastlos. Gut für Handel und Anerkennung.
      Du kannst dich konzentrieren und bist wissenschaftlich begabt, originell und intuitiv.
      Du kommst nicht so voran, wie du solltest. Lass dich in keine unklugen Pläne ziehen.`),
    uranus: zeilen(`Du bist originell und etwas bohemehaft. Dein Schicksal hebt dich plötzlich und wirft dich wieder um. Zuweilen bist du zu offen.
      Plötzliche Gewinne und Verluste. Du kannst durch eine Erfindung ein Vermögen gewinnen und wieder verlieren.
      Du bist eigenartig, erfinderisch und neugierig. Du bekommst viele seltsame Briefe.
      Viele unerwartete Veränderungen im Heim und seltsame Szenen mit den Eltern.
      Sehr seltsame Liebesgeschichten und romantische Abenteuer. Wähle Bekanntschaften sorgfältig.
      -
      Seltsame Ereignisse in Ehe und Partnerschaft. Meide Fremde und Sonderlinge.
      Du interessierst dich tief für andere Ebenen des Daseins und träumst sehr klar.
      Gut für Metaphysik, Erfindungen und alles Fantasievolle, auch für Antiquitäten. Seltsame Träume.
      Plötzliche Wechsel deiner Stellung, mal angesehen, mal in Verruf.
      Du findest deine treuesten Freunde unter originellen Denkern, Erfindern und Sonderlingen.
      Entfremdung von Heimat oder Freunden ist möglich. Meide, wer nicht ganz geradeheraus ist.`),
    neptun: zeilen(`Seltsame Erlebnisse und bemerkenswerte Episoden. Du bist romantisch und medial.
      Seltsame Erfahrungen mit Geld. Vielleicht kannst du singen. Meist ein schwacher Einfluss.
      Seltsame Ereignisse in der Familie, etwa mit einem Bruder oder einer Schwester. Sei vorsichtig mit Briefen.
      Ungewöhnliche Vorkommnisse daheim und gegen Ende des Lebens.
      Eigentümliche Kinder oder sehr seltsame Vergnügungen.
      Untergebene könnten dich betrügen.
      Eine sehr ungewöhnliche Ehe. Lass den Verstand die Wahl des Gefühls prüfen.
      Darüber ist nichts Bestimmtes bekannt.
      Sehr merkwürdige Träume, manchmal Visionen.
      Ungewöhnlicher Beruf, unerwartete Ehren oder das Gegenteil.
      Seltsame Freundschaften und Hellsicht.
      Mächtige Gegner und Verrat durch scheinbare Freunde.`),
  },
  aspekte: {
    "sonne-mond": ["Keine günstige Stellung, außer für weit Fortgeschrittene. Sie kann deine Erfahrungen in manche Richtung begrenzen.", "Verbessert dein ganzes Horoskop. Erfolg auf vielerlei Weise, viele deiner Wünsche gehen in Erfüllung.", "Bringt Hindernisse und Verzögerungen. Suche nicht nach Beliebtheit und sei vorsichtig mit Vorgesetzten."],
    "sonne-merkur": ["Eine zweifelhafte Stellung. Bei den meisten bleibt sie eine bloße Anlage, bis die Seele entwickelt ist.", "", ""],
    "sonne-venus": ["Weckt alles Frohe und Selige in dir. Viel Freude und Glück werden folgen.", "", ""],
    "sonne-mars": ["In diesem Leben kämpfen dein Wille und deine Wünsche miteinander.", "Mut und Kraft. Du setzt dich mit Energie durch und wirst selten aufgehalten.", "Ein gewisser Konflikt zwischen deinem Willen und deinen Wünschen."],
    "sonne-jupiter": ["Weckt die edelste Seite deines Wesens. Du wirst gedeihen und viele Gelegenheiten finden.", "Du bekommst den Erfolg, den du verdienst. Wohlwollend, mitfühlend und heiter in Schwierigkeiten.", "Verzögert das Gute, das Jupiter verspricht. Hindert den gesellschaftlichen Aufstieg."],
    "sonne-saturn": ["Du kannst zu Macht aufsteigen, aber nur, um zu fallen, wenn du nicht bescheiden bleibst.", "Geduldig, klug, ehrlich. Du wirst geachtet und kannst verantwortungsvolle Posten haben, wenn du willst. Ältere helfen dir.", "Sehr unglücklich: bringt Kummer. Du wirst begrenzt und kannst deine Ziele nicht erreichen."],
    "sonne-uranus": ["Macht dich einzigartig. Irgendwann im Leben spielst du eine wichtige Rolle.", "Sehr günstig für alle, die darauf ansprechen: erfinderisch, originell, selbständig.", "Seltsame Erfahrungen, vielleicht Entfremdung von denen, die du liebst. Denke gut nach, bevor du handelst."],
    "sonne-neptun": ["Dein Leben verläuft anders als das der meisten. Ein eigener, feiner Zauber zieht andere an.", "Gut für dein geistiges Wachstum, durch Erfahrungen, die du kaum beschreiben kannst.", "Andere können dich täuschen. Du musst auf manches verzichten, woran dein Herz hängt."],
    "mond-merkur": ["Glänzender Verstand und schnelle, genaue Wahrnehmung. Pflege Wahrheit und Ehrlichkeit.", "Beste geistige Fähigkeiten. Erfolg durch Witz und schnelle Auffassung, auch beim Schreiben.", "Eher unglücklich, aber es schärft deinen Witz. Etwas spöttisch, wenn du gereizt bist."],
    "mond-venus": ["Du liebst Feines und Künstlerisches und hast bei den meisten Vorhaben Glück. Liebevoll und angenehm.", "Verspricht dir eine erfolgreiche Reise durchs Leben. Geschmackvoll, liebevoll, nie ohne Freunde.", "Kummer und Enttäuschung, besonders daheim. Vergnügungen meidest du besser."],
    "mond-mars": ["Du handelst impulsiv und lehnst jede Kontrolle ab. Überlege gut, Vorsicht ist der bessere Teil der Tapferkeit.", "Macht dich heiter und verbessert dein Wesen.", "Sehr unglücklich, zuweilen durch eigene Unbesonnenheit."],
    "mond-jupiter": ["Ein glückliches, friedliches Leben. Welche Schwierigkeiten auch kommen, am Ende hast du Erfolg.", "Einer der günstigsten Aspekte überhaupt. Wohlstand und gesellschaftlicher Aufstieg.", "Jupiter kann dir nicht allen Segen geben. Geldverlust durch Verschwendung oder Sorglosigkeit."],
    "mond-saturn": ["Hemmt dich in vieler Hinsicht. Deine frühe Umgebung gab dir nicht, was du brauchtest.", "Klug, sparsam, treu, zuverlässig. Du kannst organisieren und hast Erfolg mit älteren Menschen.", "Gilt gewöhnlich als schlechtester Aspekt überhaupt. Lege Selbstsucht und Unzufriedenheit ab."],
    "mond-uranus": ["Irgendwann im Leben wichtige, plötzliche Veränderungen. Eine bewegte Laufbahn.", "Liebe zu Okkultem, besonders zur Astrologie. Originell, vielleicht erfinderisch.", "Plötzliche Schwierigkeiten. Sei vorsichtig mit Fremden. Du tust Dinge, die du später bereust."],
    "mond-neptun": ["Dein Leben ist vermutlich voll seltsamer Erfahrungen. Unterscheide zwischen Regung und Überlegung.", "", ""],
    "merkur-venus": ["", "", ""],
    "merkur-mars": ["", "Scharf und tätig. Du kannst fast alles erreichen, wenn du dich konzentrierst. Witzig, zeichnerisch begabt.", "Impulsiv, spöttisch, mutig, etwas zu wagemutig. Du sagst leicht mehr, als du meinst."],
    "merkur-jupiter": ["Froh und hoffnungsvoll, du siehst die helle Seite. Lass dir deine Intuition nicht nehmen.", "Einer der besten Aspekte für den Geist.", ""],
    "merkur-saturn": ["", "Unaufdringlicher Einfluss auf andere. Ernst und treu.", "Eher unglücklich, besonders wenn du dir Sorgen machst. Verzögerungen und Widerstand Älterer."],
    "merkur-uranus": ["Gut für eigenständiges Denken und Erfindungen. Werde aber kein Sonderling, sonst versteht man dich falsch.", "Einer der besten Aspekte Merkurs, für alle, die geistig voranschreiten. Geeignet für Astrologie.", "Kritisch und zuweilen sprunghaft. Vorsicht mit Fremden und bei Unterschriften."],
    "merkur-neptun": ["", "", "Kann nützlich werden, wenn du die niedere Wirkung überwindest: poetische oder musikalische Neigungen."],
    "venus-mars": ["Starke Vorlieben und Abneigungen, vielleicht Liebe auf den ersten Blick. Sei nicht vorschnell.", "In vieler Hinsicht glücklich, besonders im Gefühl. Großzügig mit Geld, Glück in Finanzen und Liebe.", "Unglücklich, aber belebt deine Gefühle. Zu großzügig, man nutzt dich vielleicht aus."],
    "venus-jupiter": ["Sehr harmonisch, wirkt aber erst zu bestimmten Zeiten im Leben.", "Einer der friedlichsten Aspekte. Gewinn durch Reisen oder Erbschaft, glückliche Liebe.", "Im Allgemeinen unwichtig. Verluste nur für die, die von Natur aus verschwenderisch sind."],
    "venus-saturn": ["Eigenartig und schwer zu deuten. Du liebst Altes, bist sparsam und klug, aber mit Enttäuschungen im Gefühl.", "Beständig, sparsam, treu als Freund. Du könntest reich werden, wenn du es je wolltest.", ""],
    "venus-uranus": ["Romantik oder eine angenehme, unerwartete Veränderung. Ungewöhnliche Bindungen.", "Günstig für alles Originelle. Fortschrittliche Ansichten, plötzliche Gewinne, unerwartete Reisen.", "Kein Glück in der Liebe. Unerwartete Enttäuschungen und Geldverluste, meide riskante Geschäfte."],
    "venus-neptun": ["Im Ganzen gut. Ein Hauch Mystik, erweitert Mitgefühl und Zuneigung.", "Du bist empfänglich für die Schönheit der Natur und hohe Ideale. Sie zu leben ist schwerer. Du liebst das Meer.", "Sehr ernst, berührt das ganze Gefühlsleben. Reinige deine Liebe von allem Selbstsüchtigen."],
    "mars-jupiter": ["Nicht gut für Jupiter. Verschwenderisch und zu großzügig.", "Etwas verschwenderisch. Stolz, würdevoll, selbständig, in vielem ein Pionier.", "Geldverlust durch Verschwendung. Eher Verschwender als Geizhals. Meide Prozesse."],
    "mars-saturn": ["Gilt als sehr schlecht. Es gibt aber kein wirkliches Übel, du kannst daraus etwas Gutes machen.", "Ehrgeizig, beharrlich, mutig, dabei taktvoll. Viel von einem Helden.", "Ungünstig ohne Selbstbeherrschung. Sehr mutig, aber spöttisch und bei Gefahr leichtsinnig."],
    "mars-uranus": ["Viel Energie, aber reizbar und zu tätig für das eigene Wohl. Liebe zu Mystik und Astrologie.", "Ein wunderbarer Aspekt für alle, die darauf ansprechen. Selbstvertrauen, erfinderisch, fortschrittlich.", "Etwas sprunghaft, begeistert, zuweilen reizbar und zu heftig."],
    "mars-neptun": ["Außerordentliche Energie für gewaltige Unternehmungen, aber mit der Gefahr, sich zu übernehmen.", "Führungskraft und angenehme Ausstrahlung. Du kannst Großes planen.", "Ungünstig: maßlose Begeisterung und Gesellschaft, die du besser meidest."],
    "jupiter-saturn": ["Gut für Saturn, nicht für Jupiter. Gut für dich, wenn du Hoffnung pflegst.", "", "Nicht günstig. Zuweilen mutlos, zuweilen Verluste."],
    "jupiter-uranus": ["Wirkt nur dort, wo in dir ein Genie schlummert.", "Wichtig für alle, die geistig voranschreiten. Plötzliche, unerwartete Gewinne.", "Kein Glück: verdirbt das Gute Jupiters. Unerwartete Verluste, teure Streitigkeiten. Meide Fremde."],
    "jupiter-neptun": ["Eigenartige religiöse Neigungen und Überschwang. Halte deinen Pegasus im Zaum.", "Gut für weltlichen Wohlstand und geistiges Wohl, wenn du es zu nutzen weißt.", "Nicht ganz günstig. Selbstgefühl und Stolz müssen vergeistigt werden."],
    "saturn-uranus": ["", "", ""],
    "saturn-neptun": ["", "Wunderbare Ausdauer trotz Hindernissen. Du gehst zufrieden deinen eigenen Weg.", ""],
    "uranus-neptun": ["Kommt nur etwa einmal im Jahrhundert vor. Zeigt sich im Wesen kaum, außer andere Planeten wirken mit.", "Hat wenig Wirkung auf dein äußeres Leben, mehr auf dein Inneres.", "Kaum direkte Wirkung. In dir ringen zwei Seiten, das kann dein Denken plötzlich ändern."],
  },
};

const REIHE = { konjunktion: 0, sextil: 1, trigon: 1, quadrat: 2, opposition: 2 };
// Text eines Buches zu einem Aspekt oder "" ohne Eintrag
export const klassischerAspekt = (buch, { a, b, art }) => (buch.aspekte[`${a.id}-${b.id}`] ?? buch.aspekte[`${b.id}-${a.id}`])?.[REIHE[art.id]] ?? "";
// Texte zu Zeichen und Haus eines Himmelskörpers; ohne Uhrzeit gibt es kein Haus
export const klassischerStand = (buch, p) => ({ zeichen: buch.zeichen[p.id]?.[p.zeichen] ?? "", haus: p.haus ? buch.haus[p.id]?.[p.haus - 1] ?? "" : "" });
