/**
 * Dimensions d'ouverture des fenêtres de fiche d'item, PAR TYPE, PAR VERSION DE RÈGLES et PAR STYLE.
 *
 * Pourquoi ici et pas dans chaque feuille : le style est un réglage utilisateur
 * (`styleItemSheet`, portée `user`), donc une valeur connue seulement à
 * l'exécution. Un `static DEFAULT_OPTIONS.position` est évalué une fois au
 * chargement de la classe : il ne peut pas dépendre du style. Il faut donc
 * choisir la taille à la construction de la fiche — et une table unique vaut
 * mieux que trente-deux paires de valeurs éparpillées, dans l'esprit de
 * `variables.less` pour la mise en page.
 *
 * COMMENT CONFIGURER : un bloc par type, une ligne par version dont le jeu fournit la fiche de ce
 * type (voir Version.compatible), deux couples de nombres. Les lignes se répètent d'une version à
 * l'autre quand les fiches se ressemblent : c'est voulu, chaque version se règle à part. Une
 * version absente de son type ouvre la fenêtre de repli. Les colonnes sont alignées, on règle en
 * lisant verticalement.
 *
 * Les valeurs livrées ici sont EXACTEMENT celles qui étaient déclarées dans les
 * trente-deux feuilles, recopiées à l'identique dans les deux colonnes. La mise
 * en place ne change donc rien à l'affichage : la colonne `classique` est le
 * bouton de réglage, encore vierge.
 *
 * Repères mesurés lors du portage ashbury, à garder en tête en réglant :
 *   - trois colonnes ne tiennent pas sous 950 px (l'illustration de l'habitus
 *     tombait à 77 px, le vécu embarqué à 27 px à 900) ;
 *   - 1220 convient aux fiches à trois colonnes, 1400 au métamorphe.
 */

//  type
//      version    classique              ashbury
//                   larg.  haut.          larg.  haut.
const POSITIONS = {

    alchimie: {
        v5:       { classique: [  550, 500 ], ashbury: [  700, 500 ] },
    },

    appel: {
        v5:       { classique: [  750, 550 ], ashbury: [ 1190, 585 ] },
    },

    arcane: {
        v5:       { classique: [  850, 700 ], ashbury: [  850, 700 ] },
    },

    arme: {
        v5:       { classique: [  980, 600 ], ashbury: [ 1000, 800 ] },
    },

    armure: {
        v5:       { classique: [  680, 400 ], ashbury: [  750, 800 ] },
    },

    aspect: {
        v5:       { classique: [  750, 550 ], ashbury: [  850, 700 ] },
    },

    atlanteide: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    capacite: {
        v5:       { classique: [  550, 500 ], ashbury: [  850, 680 ] },
    },

    catalyseur: {
        v5:       { classique: [  550, 500 ], ashbury: [  700, 500 ] },
    },

    chute: {
        v5:       { classique: [  550, 500 ], ashbury: [  850, 700 ] },
    },

    competence: {
        v2:       { classique: [  550, 500 ], ashbury: [  800, 470 ] },
        v3:       { classique: [  730, 500 ], ashbury: [  800, 470 ] },
        v5:       { classique: [  550, 500 ], ashbury: [  800, 470 ] },
        eidolon:  { classique: [  550, 500 ], ashbury: [  800, 470 ] },
    },

    divination: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    dracomachie: {
        v5:       { classique: [  960, 670 ], ashbury: [  960, 670 ] },
    },

    formule: {
        v5:       { classique: [ 1340, 730 ], ashbury: [ 1385, 780 ] },
    },

    groupe: {
        v5:       { classique: [  650, 550 ], ashbury: [  900, 550 ] },
    },

    habitus: {
        v5:       { classique: [  850, 550 ], ashbury: [ 1220, 720 ] },
    },

    invocation: {
        v5:       { classique: [ 1040, 730 ], ashbury: [ 1220, 700 ] },
    },

    magie: {
        v5:       { classique: [  550, 500 ], ashbury: [  850, 650 ] },
    },

    materiae: {
        v5:       { classique: [  550, 500 ], ashbury: [  700, 500 ] },
    },

    metamorphe: {
        v5:       { classique: [  970, 750 ], ashbury: [ 1400, 820 ] },
    },

    ordonnance: {
        v5:       { classique: [  550, 500 ], ashbury: [  600, 235 ] },
    },

    passe: {
        v5:       { classique: [  550, 500 ], ashbury: [  850, 700 ] },
    },

    periode: {
        v2:       { classique: [  750, 795 ], ashbury: [  900, 780 ] },
        v3:       { classique: [  750, 795 ], ashbury: [  900, 780 ] },
        v5:       { classique: [  750, 795 ], ashbury: [  900, 780 ] },
        eidolon:  { classique: [  750, 795 ], ashbury: [  900, 780 ] },
        litorien: { classique: [  750, 795 ], ashbury: [  900, 780 ] },
    },

    pratique: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    quete: {
        v5:       { classique: [  550, 500 ], ashbury: [  900, 750 ] },
    },

    rite: {
        v5:       { classique: [  750, 550 ], ashbury: [  960, 670 ] },
    },

    rituel: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    savoir: {
        v5:       { classique: [  550, 500 ], ashbury: [  900, 750 ] },
    },

    science: {
        v5:       { classique: [  550, 500 ], ashbury: [  820, 620 ] },
    },

    sort: {
        v5:       { classique: [  850, 550 ], ashbury: [ 1220, 920 ] },
    },

    technique: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    tekhne: {
        v5:       { classique: [  550, 500 ], ashbury: [  960, 670 ] },
    },

    vecu: {
        v5:       { classique: [  880, 580 ], ashbury: [ 1220, 760 ] },
    },

};

/**
 * Repli pour un type absent de la table — un type ajouté dont on aurait oublié
 * la ligne ouvrira une fenêtre viable plutôt que la fenêtre par défaut de
 * Foundry, qui ignore la mise en page du système.
 */
const POSITION_DEFAUT = { classique: [ 850, 650 ], ashbury: [ 1220, 720 ] };

/**
 * @param type    Le type d'item (`document.type`).
 * @param style   La valeur du réglage `styleItemSheet`.
 * @param version La version de règles de la fiche (la version de travail, voir Version.world).
 * @returns { width, height } prêt à être posé dans les options d'application.
 */
export function positionOf(type, style, version) {
    const parVersion = POSITIONS[type]?.[version] ?? POSITION_DEFAUT;
    // Un style inconnu (réglage corrompu, style ajouté sans mettre la table à
    // jour) retombe sur `classique`, qui est le défaut du réglage lui-même.
    const couple = parVersion[style] ?? parVersion.classique ?? POSITION_DEFAUT.classique;
    const [width, height] = couple;
    return { width, height };
}
