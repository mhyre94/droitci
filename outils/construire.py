#!/usr/bin/env python3
"""Reconstruit data/lexique.json et data/questions.json à partir de notions.txt et langues.txt.
Lancer : python3 outils/construire.py   (sans danger à relancer)"""
import json, os, re, unicodedata, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
lire = lambda n: json.load(open(os.path.join(R, n), encoding='utf-8'))
ici = lambda n: open(os.path.join(os.path.dirname(os.path.abspath(__file__)), n), encoding='utf-8').read().splitlines()
simple = lambda s: unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
slug = lambda s: re.sub('[^a-z0-9]+', '-', simple(s)).strip('-')

MATIERES = [('intro', 'Introduction au droit', 'L1'), ('personnes', 'Droit des personnes', 'L1'), ('consti', 'Droit constitutionnel', 'L1'), ('institutions', 'Institutions juridictionnelles', 'L1'), ('histoire', 'Histoire du droit', 'L1'), ('ri', 'Relations internationales', 'L1'),
  ('famille', 'Droit de la famille', 'L2'), ('obligations', 'Droit des obligations', 'L2'), ('biens', 'Droit des biens', 'L2'), ('admin', 'Droit administratif', 'L2'), ('penal', 'Droit pénal', 'L2'), ('finances', 'Finances publiques', 'L2'), ('affaires', 'Droit des affaires OHADA', 'L2'),
  ('societes', 'Droit des sociétés', 'L3'), ('speciaux', 'Contrats spéciaux', 'L3'), ('travail', 'Droit du travail', 'L3'), ('procivile', 'Procédure civile et exécution', 'L3'), ('fiscal', 'Droit fiscal', 'L3'), ('libertes', 'Libertés publiques', 'L3'),
  ('suretes', 'Droit des sûretés', 'M'), ('collectives', 'Procédures collectives', 'M'), ('arbitrage', 'Arbitrage', 'M'), ('dip', 'Droit international privé', 'M'), ('intellectuelle', 'Propriété intellectuelle', 'M'), ('numerique', 'Droit du numérique', 'M'), ('bancaire', 'Droit bancaire', 'M'), ('publique', 'Marchés publics', 'M'),
  ('methodo', 'Méthodologie', 'T'), ('vocabulaire', 'Vocabulaire juridique', 'T'), ('adages', 'Latin juridique', 'T'), ('grec', 'Racines grecques', 'T'), ('anglais', 'Anglais juridique', 'T'), ('dates', 'Dates à connaître', 'T'), ('inedit', 'Droit insoupçonné', 'T')]

# Termes trop proches pour servir de piège l'un à l'autre.
PROCHES = [['Assignation', 'Citation', 'Requête', 'Saisine', 'Mise en demeure', 'Signification'], ['Prescription', 'Usucapion', 'Forclusion'], ['Cassation', 'Pourvoi'], ['Irrecevabilité', 'Fin de non-recevoir', 'Débouter'], ['Ajournement', 'Sursis à statuer', 'Avant dire droit'],
  ['Nullité', 'Rescision', 'Résolution'], ['Aliments', 'Pension alimentaire'], ['Bail', 'Emphytéose'], ['Ordonnance', 'Décret', 'Habilitation', 'Arrêté'], ['Mitoyenneté', 'Indivision'], ['Légataire', 'Ayant cause'], ['Prévenu', 'Accusé', 'Défendeur'], ['Acte authentique', 'Grosse', 'Minute'], ['Quasi-contrat', 'Fait juridique'],
  ['Litispendance', "Jonction d'instances"], ['Lésion', 'Clause abusive'], ['Régie', 'Autonomie de gestion'], ['Aveux', 'Acquiescement'], ['Antichrèse', 'Hypothèque', 'Gage', 'Droit de rétention', 'Caution'], ['Exequatur', 'Extradition'], ['Legs', 'Codicille'], ['Fait du prince', 'Force majeure'], ['Désistement', 'Transaction'], ['Arrêt', 'Jurisprudence'], ['Conclusions', 'Plaidoirie', 'Moyen', 'Réquisitoire'],
  ['Acompte', 'Arrhes'], ['OHADA', 'CCJA'], ['Instance', 'Audience', 'Action en justice']]
PROCHES_LATIN = [['Ab initio', 'Ex tunc', 'A posteriori', 'A priori'], ['Lex specialis', 'Specialia generalibus derogant', '=special'], ['In limine litis', '=limine'], ['Non bis in idem', 'Bis de eadem re ne sit actio', 'Res judicata pro veritate habetur'], ['Contra legem'], ['Intuitu personae', '=personae'], ['Jura novit curia', '=curia'],
  ['Nemo auditur propriam turpitudinem allegans', '=turpi'], ['Nemo plus juris ad alium transferre potest quam ipse habet', '=plusjuris'], ['Nemo censetur ignorare legem', '=ignore'], ['Animus', '=animus'], ['Res communis', 'Res nullius'], ['In concreto', '=concret'], ['Ex nunc', 'Lex retro non agit'], ['Dura lex, sed lex', 'Summum jus, summa injuria']]

PROCHES_PLUS = [['Présomption', 'Présomption simple', 'Présomption irréfragable'], ['Droits patrimoniaux', 'Droit réel', 'Droit personnel', 'Droits subjectifs'], ['Autorité parentale', 'Droit de garde'], ['Vices du consentement', 'Erreur', 'Violence'], ['Acte administratif unilatéral', 'Acte réglementaire', 'Acte individuel'],
  ['Infraction', 'Contravention', 'Délit', 'Crime'], ['Contribuable', 'Redevable légal'], ['Pacte sur les droits civils et politiques', 'Droits de première génération'], ['Libertés publiques', "Droits de l'homme"], ['Sûreté réelle', 'Nantissement', 'Fiducie-sûreté', 'Pacte commissoire'], ['Sûreté personnelle', 'Cautionnement', 'Garantie autonome', 'Contre-garantie', "Lettre d'intention"],
  ["Droit d'auteur", 'Droit moral', "Droit patrimonial de l'auteur"], ['État', 'Nation'], ['Magistrature du siège', 'Juge unique'], ['Meurtre', 'Assassinat'], ['Droit de propriété', 'Abusus'], ['Droits de la personnalité', "Droit à l'image", 'Droit à la vie privée'], ['Budget de l\'État', 'Loi de finances'], ['Fonds de commerce', 'Clientèle', 'Achalandage'], ['Concordat', 'Conciliation', 'Règlement préventif', 'Redressement judiciaire'],
  ['Saisie-vente', 'Saisie immobilière', 'Saisie conservatoire', 'Saisie-attribution'], ['Mise en état', 'Connexité'], ['Mariage putatif', 'Mariage posthume'], ['Corpus juris civilis', 'Digeste'], ['Vendetta', 'Loi du talion'], ['Avis à tiers détenteur', 'Recouvrement', 'Retenue à la source'], ['Traitement', 'Responsable du traitement', 'Sous-traitant'], ['Licenciement', 'Faute lourde', 'Motif économique'], ['Sentence arbitrale', 'Tribunal arbitral'],
  ['Ad valorem', 'Prorata', 'Pro rata temporis'], ['Actus reus', 'Corpus'], ['Mens rea', 'Animus', 'Animus necandi'], ['Imperium', 'Jurisdictio'], ['Theft', 'Robbery', 'Burglary'], ['Statute', 'Act of Parliament', 'Bill', 'By-law'], ['Case law', 'Precedent'], ['Bail', 'Parole', 'Probation'], ['Contract', 'Deed'], ['Estate', 'Property', 'Real estate', 'Ownership'], ['Liability', 'Tort', 'Negligence'], ['Summons', 'Subpoena'], ['Verdict', 'Sentence', 'Award'], ['Murder', 'Manslaughter'], ['Lawyer', 'Prosecutor']]

groupes = collections.defaultdict(list)
def poser_groupes(l, prefixe):
    for i, g in enumerate(l):
        nom = next((x[1:] for x in g if x[0] == '='), f'{prefixe}{i}')
        for t in g:
            if t[0] != '=': groupes[prefixe + t].append(nom)
poser_groupes(PROCHES, 'v'); poser_groupes(PROCHES_LATIN, 'l')

def lignes(nom):
    tete = None
    for l in ici(nom):
        if l.startswith('@'): tete = l[1:].split()[0]
        elif l.strip() and l[0] != '#': yield tete, [x.strip() for x in l.split('|')]

lex = lire('lexique.json')
anciens = [t for t in lex['termes'] if t.get('matiere', 'vocabulaire') == 'vocabulaire']
termes = [{'id': 'voc-' + slug(t['terme']), 'terme': t['terme'], 'definition': t['definition'], 'matiere': 'vocabulaire', 'niveau': 'T', **({'g': groupes['v' + t['terme']]} if groupes['v' + t['terme']] else {})} for t in anciens]
niveaux = {m: n for m, _, n in MATIERES}
for tete, c in lignes('notions.txt'):
    m, n = tete.split('|'); assert niveaux[m] == n, tete
    termes.append({'id': f'{m}-n-{slug(c[0])}', 'terme': c[0], 'definition': c[1] + '.', 'matiere': m, 'niveau': n, **({'g': c[2].split(',')} if len(c) > 2 and c[2] else {})})
base = [a for a in lex['adages'] if not a.get('ajout')]
adages = [{'id': 'lat-' + slug(a['latin']), 'latin': a['latin'], 'traduction': a['traduction'], 'explication': a['explication'], **({'g': groupes['l' + a['latin']]} if groupes['l' + a['latin']] else {})} for a in base]
grecs, anglais, dates = [], [], []
for t, c in lignes('langues.txt'):
    g = {'g': c[3].split(',')} if len(c) > 3 and c[3] else {}
    if t == 'latin': adages.append({'id': 'lat-' + slug(c[0]), 'latin': c[0], 'traduction': c[1], 'explication': c[2], 'ajout': 1, **g})
    elif t == 'grec': grecs.append({'id': 'grec-' + slug(c[0]), 'terme': c[0], 'racines': c[1], 'definition': c[2] + '.', **g})
    elif t == 'anglais': anglais.append({'id': 'ang-' + slug(c[0]), 'terme': c[0], 'definition': c[1], **g})
    else: dates.append({'id': 'date-' + slug(c[0]), 'terme': c[0], 'definition': c[1], **g})
def nommer(t): return t.get('terme') or t['latin']
connus = {nommer(t) for l in (termes, adages, grecs, anglais) for t in l}
for i, g in enumerate(PROCHES_PLUS):
    assert all(x in connus for x in g), [x for x in g if x not in connus]
    for l in (termes, adages, grecs, anglais):
        for t in l:
            if nommer(t) in g: t['g'] = sorted(set(t.get('g', []) + [f'p{i}']))
lex = {'termes': termes, 'adages': adages, 'grecs': grecs, 'anglais': anglais, 'dates': dates}

q = lire('questions.json')
qs = [x for x in q['questions'] if x['id'].split('-')[0] not in ('voc', 'lat', 'sens')]
for x in qs: x['niveau'] = niveaux[x['matiere']]
q = {'matieres': [{'id': i, 'nom': n, 'niveau': v} for i, n, v in MATIERES], 'questions': qs}

# Contrôles
tous = [t['id'] for l in lex.values() for t in l] + [x['id'] for x in qs]
doubles = [i for i, k in collections.Counter(tous).items() if k > 1]; assert not doubles, doubles
for fam, l, cle in [('termes', termes, 'terme'), ('adages', adages, 'latin'), ('grecs', grecs, 'terme')]:
    for t in l:
        assert t.get('definition', t.get('traduction')), t
        mots = [w[:6] for w in re.findall('[a-z]{5,}', simple(t[cle]))]
        d = simple(t.get('definition', t.get('traduction')))
        if fam != 'adages' and any(re.search(r'\b' + w, d) for w in mots): print('fuite :', t[cle], '|', t.get('definition'))
par_def = collections.defaultdict(list)
for t in termes: par_def[(t['matiere'], simple(t['definition']))].append(t['terme'])
assert all(len(v) == 1 for v in par_def.values()), [v for v in par_def.values() if len(v) > 1]
noms = collections.defaultdict(list)
for t in termes: noms[simple(t['terme'])].append(t['matiere'])
print('mêmes termes :', {k: v for k, v in noms.items() if len(v) > 1})
def ecrire(nom, o):
    L = ['{']
    for i, (k, v) in enumerate(o.items()):
        L += [f'"{k}":[', ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in v), '],' if i < len(o) - 1 else ']']
    open(os.path.join(R, nom), 'w', encoding='utf-8').write('\n'.join(L + ['}']) + '\n')
ecrire('lexique.json', lex); ecrire('questions.json', q)
print({k: len(v) for k, v in lex.items()}, 'QCM rédigés :', len(qs), 'notions :', sum(map(len, lex.values())))
