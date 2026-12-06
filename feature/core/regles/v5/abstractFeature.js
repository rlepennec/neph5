import { ActionDialog } from "./actionDialog.js";
import { IncarnationsV5 } from "../../../incarnation/regles/v5/incarnations.js";
import { Version } from "../../../../module/common/version.js";
import { AbstractManoeuver } from "../../../combat/regles/v5/manoeuver/abstractManoeuver.js";
import { Constants } from "../../../../module/common/regles/v5/constants.js";
import { AidesV5 } from "../../../../module/common/regles/v5/aides.js";
import { Liberer } from "../../../combat/regles/v5/manoeuver/liberer.js";
import { ManoeuverBuilder } from "../../../combat/regles/v5/manoeuver/manoeuverBuilder.js";
import { NephilimChat } from "../../../../module/common/regles/v5/chat.js";

export class AbstractFeature {

    /**
     * Constructor.
     * @param actor The actor which performs the action.
     */
    constructor(actor) {
        this.actor = actor;
        this.openingPolicy = 'item';
    }

    /**
     * @returns the title of the action displayed in the action dialog.
     */
    get title() {
        throw new Error("AbstractFeature.title not implemented");
    }

    /**
     * @returns the sentence displayed in the action dialog or in the chat. The sentence will be localized by the action builder.
     */
    get sentence() {
        throw new Error("AbstractFeature.sentence not implemented");
    }

    /**
     * @returns the data of the action displayed in the action dialog. 
     */
    get data() {
        throw new Error("AbstractFeature.data not implemented");
    }

    /**
     * @returns the purpose of the action.
     */
    get purpose() {
        throw new Error("AbstractFeature.purpose not implemented");
    }

    /**
     * @returns the degre of the action.
     */
    get degre() {
        throw new Error("AbstractFeature.degre not implemented");
    }

    /**
     * Create an embedded item.
     */
    async drop() {
        throw new Error("AbstractFeature.drop not implemented");
    }

    /**
     * Delete the embedded item.
     */
    async delete() {
        throw new Error("AbstractFeature.delete not implemented");
    }

    /**
     * @return the data from the embedded item.
     */
    getEmbeddedData() {
        return {};
    }

    /**
     * Edit the embedded item.
     */
    async editEmbeddedItem() {
        const item = this.openingItem();
        const sheet = item.sheet.withEmbeddedData(this.getEmbeddedData());
        if (sheet.rendered) {
            sheet.bringToFront();   // ← était sheet.bringToTop()
            sheet.maximize();
        } else {
            sheet.render(true);
        }
    }

    /**
     * @returns the embedded or the original item according to the opening policy.
     */
    openingItem() {
        switch (this.openingPolicy) {
            case 'embedded':
                return this.embedded;
            case 'item':
                return this.item;
        }
    }

    /**
     * Finalize the roll which can be overrided.
     * @param result The roll result.
     */
    async finalize(result) {
    }

    /**
     * @returns the fraternite degre.
     */
    get fraternite() {
        return this.actor.regles.fraternite(this.item.sid);
    }

    /**
     * @returns the total number of sapiences used to develop the capacity.
     */
    get sapiences() {
        return AidesV5.getSapiences(this.degre);
    }

    /**
     * @returns the number of sapiences points necessary to reach the next degre of the capacity.
     */
    get next() {
        const sapiences = AidesV5.getSapiences(this.degre + 1);
        return sapiences == null ? null : sapiences - this.sapiences;
    }

    /**
     * @returns the name of the original purpose item data.
     */
    get name() {
        return this?.item?.name;
    }

    /**
     * @returns the system identifier of the original purpose item data.
     */
    get sid() {
        return this?.item?.system?.id;
    }

    /**
     * Dépôt d'un focus ou d'une capacité, liés par époque (IncarnationsV5.PAR_EPOQUE), dans
     * l'incarnation this.periode :
     *   - déjà lié à cette incarnation : rien ;
     *   - connu d'une incarnation antérieure non désactivée : rien — l'acteur le connaît déjà ;
     *     modifier l'une de ses valeurs lui donnera son exemplaire (IncarnationsV5.ecrire) ;
     *   - connu seulement d'une incarnation postérieure non désactivée : une fenêtre nomme la
     *     plus proche et demande confirmation ; confirmé, l'incarnation reçoit son propre
     *     exemplaire, copié de celui de cette incarnation (statut, focus, pacte...) ;
     *   - connu d'aucune : il reste à le créer comme un nouveau, à la façon de chaque type.
     * @returns true s'il reste à créer l'exemplaire comme un nouveau.
     */
    async deposerParEpoque() {
        if (this.periode == null || this.sid == null) return false;
        const incarnations = new IncarnationsV5(this.actor);
        if (incarnations.exemplaireDans(this.sid, this.periode) != null) return false;

        // Connu d'une incarnation antérieure : l'acteur le connaît déjà à cette époque. Rien à
        // faire ; c'est la première modification d'une de ses valeurs qui donnera son
        // exemplaire à l'incarnation (IncarnationsV5.ecrire).
        if (incarnations.voisine(this.sid, this.periode, 'anterieure') != null) return false;

        const voisine = incarnations.voisine(this.sid, this.periode, 'posterieure');
        if (voisine == null) return true;

        const confirme = await foundry.applications.api.DialogV2.confirm({
            window: { title: game.i18n.localize("NEPHILIM.dejaConnu") },
            content: "<p>" + game.i18n.format("NEPHILIM.dejaConnuPosterieure", {
                nom: this.item?.name ?? "",
                epoque: incarnations.nomDe(voisine.incarnation.sid)
            }) + "</p>",
            rejectClose: false,
            modal: true
        });
        if (confirme === true) {
            await incarnations.creerExemplaire(voisine.item, this.periode);
        }
        return false;
    }

    /**
     * @returns the image displayed in the action panel and the chat.
     */
    get img() {
        return this.data?.img;
    }

    /**
     * @param manoeuver The identifier of the manoeuver to set.
     * @returns the instance.
     */
    setManoeuver(manoeuver) {
        this.manoeuver = ManoeuverBuilder.create(manoeuver, this);
        return this;
    }

    /**
     * @param parameters All the action parameters.  
     * @returns the action difficulty.
     */
    difficulty(parameters) {

        const b = AbstractFeature.toInt(this.data?.base?.difficulty);
        const f = AbstractFeature.toInt(parameters?.fraternite);
        const base = AbstractFeature.baseFraternite(b, f);

        // Le malus de blessure réduit d'abord le Vécu (ou la Compétence) utilisé, jusqu'à 0 ;
        // l'approche et les autres modificateurs s'ajoutent ensuite (voir baseBlessee).
        return AbstractFeature.baseBlessee(base, AbstractFeature.toInt(parameters?.blessures, this.data.blessures))
            + AbstractFeature.toInt(parameters?.modifier)
            + AbstractFeature.toInt(parameters?.approche)
            + AbstractFeature.toInt(parameters?.metamorphe, 0)
            + AbstractFeature.toInt(parameters?.mnemos)
            + this.modifier(parameters);

    }

    /**
     * @param b La difficulté de base (Vécu, Compétence…), en %.
     * @param f La Fraternité utilisée, en %, 0 sinon.
     * @returns la base complétée par la Fraternité, selon le réglage du monde.
     */
    static baseFraternite(b, f) {
        switch (game.settings.get('neph5e', 'fraternitePolicy')) {
            case 'bonus': {
                const ps = AidesV5.getSapiences(b/10) + AidesV5.getSapiences(f/10);
                return AidesV5.getLevel(ps) * 10;
            }
            case 'maximum':
                return Math.max(b, f);
            case 'standard':
                return b + AidesV5.fraterniteBonus(f/10) * 10;
        }
        return null;
    }

    /**
     * Décompose la difficulté pour le détail du jet (réglage « Jets détaillés »). Suit le
     * calcul de difficulty() : une sous-classe qui redéfinit l'une redéfinit l'autre. Si les
     * termes ne retombent pas sur la difficulté, l'écart est affiché comme « autres ».
     * @param parameters All the action parameters.
     * @returns { termes, total } : les termes lisibles et leur somme.
     */
    difficultyTerms(parameters) {
        const termes = [];
        const b = AbstractFeature.toInt(this.data?.base?.difficulty);
        const f = AbstractFeature.toInt(parameters?.fraternite);
        const base = AbstractFeature.baseFraternite(b, f);
        termes.push((this.data?.base?.name ?? "base") + " " + b);
        if (f !== 0) {
            termes.push("fraternité " + f + " → " + base);
        }
        const blessures = AbstractFeature.toInt(parameters?.blessures, this.data?.blessures);
        let total = AbstractFeature.baseBlessee(base, blessures);
        if (blessures !== 0) {
            termes.push("blessures " + AbstractFeature.signe(blessures) + " → " + total);
        }
        total += AbstractFeature.terme(termes, "modificateur", parameters?.modifier);
        total += AbstractFeature.terme(termes, "approche", parameters?.approche);
        total += AbstractFeature.terme(termes, "métamorphe", parameters?.metamorphe);
        total += AbstractFeature.terme(termes, "mnémos", parameters?.mnemos);
        total += this.modifierTerms(parameters, termes);
        return { termes, total };
    }

    /**
     * Ajoute au détail de la difficulté le modificateur propre à l'action (voir modifier).
     * Une sous-classe peut le décomposer davantage.
     * @param parameters All the action parameters.
     * @param termes     Les termes déjà posés.
     * @returns la valeur ajoutée, égale à modifier(parameters).
     */
    modifierTerms(parameters, termes) {
        return AbstractFeature.terme(termes, this.modifierLabel(), this.modifier(parameters));
    }

    /**
     * @returns le libellé du modificateur propre à l'action (voir modifier).
     */
    modifierLabel() {
        return "action";
    }

    /**
     * Ajoute un terme non nul au détail de la difficulté.
     * @param termes  Les termes déjà posés.
     * @param libelle Le libellé du terme.
     * @param valeur  Sa valeur, en %.
     * @returns la valeur entière ajoutée, 0 si elle est nulle ou absente.
     */
    static terme(termes, libelle, valeur) {
        const v = AbstractFeature.toInt(valeur);
        if (!isNaN(v) && v !== 0) {
            termes.push(libelle + " " + AbstractFeature.signe(v));
            return v;
        }
        return 0;
    }

    /**
     * @param v Une valeur entière.
     * @returns la valeur signée : « +10 », « −20 », « 0 ».
     */
    static signe(v) {
        return v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0";
    }

    /**
     * Le détail d'un jet (réglage « Jets détaillés ») : la décomposition de la difficulté,
     * puis la lecture du dé.
     * @param parameters All the action parameters.
     * @param total      Le résultat du d100.
     * @param difficulty La difficulté du jet.
     * @returns les lignes du détail, vide si le réglage est inactif.
     */
    detailsOf(parameters, total, difficulty) {
        if (game.settings.get('neph5e', 'jetsDetailles') !== true) {
            return [];
        }
        const details = [];
        try {
            const { termes, total: somme } = this.difficultyTerms(parameters);
            if (somme !== difficulty) {
                termes.push("autres " + AbstractFeature.signe(difficulty - somme));
            }
            details.push("Difficulté : " + termes.join(", ") + " = " + difficulty);
        } catch (err) {
            console.warn("Nephilim | Détail de la difficulté indisponible", err);
            details.push("Difficulté : " + difficulty);
        }
        details.push("Jet : " + AbstractFeature.lectureDe(total, difficulty));
        return details;
    }

    /**
     * @param total      Le résultat du d100.
     * @param difficulty La difficulté du jet.
     * @returns la lecture du dé, selon evaluate() : par exemple « 34 ≤ 80 → réussite,
     *          marge 3 », « 44 ≤ 80 → double, critique, marge 4 », « 85 > 80 → échec ».
     */
    static lectureDe(total, difficulty) {
        const { success, fumble, critical, margin } = AbstractFeature.evaluate(total, difficulty);
        let texte;
        if (total === 100) {
            texte = "100 → " + (fumble ? "double, échec désastreux" : "échec automatique");
        } else if (total === 1) {
            texte = "1 → réussite automatique";
        } else {
            texte = total + (success ? " ≤ " : " > ") + difficulty + " → ";
            texte += fumble ? "double, échec désastreux"
                : critical ? "double, critique"
                : success ? "réussite"
                : "échec";
        }
        if (success && margin !== 0) {
            const dizaine = Math.floor(total / 10);
            texte += ", marge " + margin;
            if (margin !== dizaine) {
                texte += " (" + dizaine + " + " + (margin - dizaine) + " au-delà de 100)";
            }
        }
        return texte;
    }

    /**
     * @param parameters All the action parameters.  
     * @returns the action note.
     */
    note(parameters) {
        return null;
    }

    /**
     * Application du malus de blessure : « on commence par enlever le malus au Vécu utilisé,
     * avec un minimum de 0. Un Nephilim peut toujours utiliser une approche ; son degré de
     * Ka-élément vient alors s'ajouter à ce Vécu réduit du malus, même si ce Vécu est réduit à
     * zéro. » Vécu vaut ici aussi pour Compétence et Menace.
     * @param base      La difficulté de base (Vécu, Compétence ou Menace), en %.
     * @param blessures Le malus de blessure, négatif ou nul, en %.
     * @returns la base réduite du malus, jamais négative.
     */
    static baseBlessee(base, blessures) {
        return Math.max(0, base + blessures);
    }

    /**
     * @param parameters All the action parameters.
     * @returns the action modifier.
     */
    modifier(parameters) {
        return 0;
    }

    /**
     * @param parameters All the action parameters.
     * @returns the condition modifier.
     */
    condition(parameters) {
        return 0;
    }

    /**
     * @param parameters All the action parameters.
     * @returns the aide modifier.
     */
    aide(parameters) {
        return 0;
    }

    /**
     * Initialize the action. An action dialog is displayed, allowing the user to
     * customize the action roll by adding modifier for example.
     */
    async initializeRoll() {
        await new ActionDialog(this.actor, this)
            .withTitle(this.title)
            .withData(this.data)
            .render(true);
    }

    /**
     * @param result The result to apply.
     */
    async apply(result) {
        if (this.manoeuver != null) {
            if (this.manoeuver.clearViser === true) {
                for (let w of this.actor.items.filter(i => i.type === 'arme' && (Version.data(i).type === Constants.FEU || Version.data(i).type === Constants.TRAIT))) {
                    await w.update({ [Version.path(w, 'cible')]: null });
                    await w.update({ [Version.path(w, 'visee')]: 0 });
                }
            }
            await this.manoeuver.apply(this);
        }
        const data = this.data;
        if (this.manoeuver != null) {
            data.sentence = game.i18n.localize(AbstractManoeuver.clef(this.manoeuver.id, "Sentence")).replaceAll("${arme}", this?.weapon?.name);
        }
        if (this.manoeuver?.id === Liberer.ID) {
            data.sentence = "tente de" + data.sentence;
        }
        await new NephilimChat(this.actor)
            .withTemplate("systems/neph5e/feature/core/regles/v5/chat.hbs")
            .withData({
                actor: this.actor,
                sentence: data.sentence,
                richSentence: data.richSentence,
                img: data.img,
                difficulty: result.difficulty,
                total: result.roll._total,
                result: result.sentence,
                extra: result.extra,
                detailsJet: result.details,
                impact: this.displayedImpact()
            })
            .withRoll(result.roll)
            .withFlags(result.opposed && result.success === true ? {
                neph5e: {
                    opposed: {
                        actor: this.actor.id,
                        purpose: this.purpose,
                        result: result
                    }
                }
            } : {})
            .create();
        await this.finalize(result);
    }

    /**
     * Roll the action with the custom parameters.
     * @param parameters All the action parameters.  
     */
    async roll(parameters) {
        this.manoeuver = ManoeuverBuilder.create(parameters.manoeuver, this);
        const roll = await new Roll("1d100").roll();
        const result = this.resultOf(parameters, roll);
        await this.apply(result);
    }

    /**
     * Compare the dice roll with the specified difficulty.
     * @param parameters The roll parameters.
     * @param roll       The dice roll.
     * @return the result.
     */
    resultOf(parameters, roll) {
        const difficulty = this.difficulty(parameters);
        const { success, fumble, critical, margin } = AbstractFeature.evaluate(roll._total, difficulty);
        const fail = !success;
        let sentence = "";
        if (fumble) {
            sentence = "échoue de façon désastreuse";
        } else if (fail) {
            sentence = "échoue";
        } else {
            sentence = "réussit";
            if (critical) {
                sentence = sentence + " de façon spectaculaire";
            }
            sentence = sentence + this.marginSentence(margin);
        }
        return {
            difficulty: difficulty,
            roll: roll,
            opposed: parameters.opposed,
            success: !fail,
            fumble: fumble,
            critical: critical,
            margin: margin,
            sentence: sentence,
            extra: game.settings.get('neph5e', 'extraChatMessages') === true ? this.extraChatSentence(fumble, fail, critical, margin) : null,
            details: this.detailsOf(parameters, roll._total, difficulty)
        }
    }

    /**
     * May be override.
     * @param fumble   True if fumble.
     * @param fail     True if failed.
     * @param critical True if critical success.
     * @param margin   The margin success.
     * @returns the extra chat sentence to display if necessary.
     */
    extraChatSentence(fumble, fail, critical, margin) {
        return null;
    }

    /**
     * @param manoeuver The optional identifier of the manoeuver to process.
     * @returns the allowed approches according to the actor and the manoeuver.
     */
    approches(manoeuver) {
        // La manœuvre est créée pour cette action : ses approches peuvent en dépendre (ex:
        // Tirer, selon que la cible est visée ou non), elles sont donc déjà à jour ici.
        return manoeuver == null ? this.actor.regles.approches() : ManoeuverBuilder.create(manoeuver, this).approchesOf(this.actor);
    }

    /**
     * @returns the impact displayed with the action in the chat, null to hide it.
     */
    displayedImpact() {
        return this.impact();
    }

    /**
     * @param manoeuver The identifier of the manoeuver, by default the registered one.
     * @returns the impact according to the weapon, the manoeuver and the actor.
     */
    impact(manoeuver) {
        if (manoeuver != null) {
            return ManoeuverBuilder.create(manoeuver, this).impactOf(this.actor, this.weapon);
        }
        if (this.manoeuver != null) {
            return ManoeuverBuilder.create(this.manoeuver.id, this).impactOf(this.actor, this.weapon);
        }
    }

    /**
     * @param manoeuver The identifier of the manoeuver, by default the registered one.
     * @returns the absorption according to the manoeuver and the actor.
     */
    absorption(manoeuver) {
        if (manoeuver != null) {
            return ManoeuverBuilder.create(manoeuver, this).absorptionOf();
        }
        if (this.manoeuver != null) {
            return ManoeuverBuilder.create(this.manoeuver.id, this).absorptionOf();
        }
    }

    /**
     * @param manoeuver The identifier of the manoeuver to describe.
     * @returns la clef de traduction de sa description, dans le contexte de cette action : la
     *          manœuvre est créée pour elle, donc elle se décrit selon ce à quoi elle répond
     *          (ex: Parer).
     */
    descriptionKey(manoeuver) {
        return ManoeuverBuilder.create(manoeuver, this)?.descriptionKey();
    }

    /**
     * @param sid The system identifier of the item for which to return the degre.
     * @returns the degre from the periodes.
     */
    degreFromPeriodes(sid) {
        return new IncarnationsV5(this.actor).degre(sid);
    }
    
    /**
     * @param sid The system identifier of the item for which to return the details.
     * @returns the details by periode of the specified item.
     */
    detailsFromPeriodes(sid) {
        const details = [];
        const original = AbstractFeature.original(sid);
        const incarnations = new IncarnationsV5(this.actor);
        if (original.type === 'competence') {
            for (let v of incarnations.vecusActifs()) {
                const item = game.items.find(i => i.sid === v.sid);
                if (Version.data(v).competences?.find(c => c === sid) != null) {
                    const degre = incarnations.degreAcquis(v);
                    const sapiences = AbstractFeature.degreToSapiences(degre);
                    details.push({
                        name: item.name,
                        degre: degre,
                        sapiences: sapiences});
                }
            }
        } else {
            for (let apport of incarnations.apports(sid)) {
                details.push({
                    name: incarnations.incarnation(apport.periode)?.name,
                    degre: apport.degre,
                    sapiences: "-"});
            }
        }
        return details;
    }

    /**
     * @param n The number to evaluate.
     * @returns true if a double has been rolled.
     */
    static isDouble(n) {
        return n === 11 || n === 22 || n === 33 || n === 44 || n === 55 || n === 66 || n === 77 || n === 88 || n === 99 || n === 100;
    }

    /**
     * @param value        The value to evaluate.
     * @param defaultValue The optional default value.
     * @returns the integer value or the default value or 0 if an error occurs.
     */
    static toInt(value, defaultValue) {
        return value == null ? (defaultValue == null ? 0 : defaultValue) : parseInt(value);
    }

    /**
     * @param sapiences The number of point of sapience.
     * @returns the degre which can be reached if the sapience points are spent.
     */
    static sapiencesToDegre(sapiences) {
        let degre = 0;
        let cost = 0;
        while (cost <= sapiences) {
            degre = degre + 1;
            cost = AbstractFeature.degreToSapiences(degre);
        }
        return degre - 1;
    }

    /**
     * @param degre The level to reach.
     * @returns the the total sapience point to reach the specified level.
     */
    static degreToSapiences(degre) {
        const costs = [0, 1, 3, 6, 10, 15, 25, 40, 60, 90, 140];
        return degre < 11 ? costs[degre] : 140 + (degre-10) * 100;
    }

    /**
     * @param sid The system identifier.
     * @returns the specified world item.
     */
    static original(sid) {
        return game.items.find(i => i.sid === sid);
    }

    /**
     * @param actor The actor object which owns the item.
     * @param sid   The system identifier. 
     * @returns the specified actor item.
     */
    static embedded(actor, sid) {
        return actor.items.find(i => i.sid === sid);
    }

    /**
     * @param actor The actor object which performs the action.
     * @param scope Indicates if scope is 'actor' or 'simulacre'.
     * @returns the targeted actor object according to the scope.
     */
    static actor(actor, scope) {
        switch (actor.type) {
            case 'figure':
                switch (scope) {
                    case 'actor':
                        return actor;
                    case 'simulacre':
                        return AbstractFeature.simulacre(actor);
                }
            case 'figurant':
                switch (scope) {
                    case 'actor':
                        return actor;
                    default:
                        throw new Error("Vecu.actor scope " + scope + " not implemented");
                }
            default:
                throw new Error("Vecu.actor type " + actor.type + " not implemented");
        }
    }

    /**
     * @param actor The actor object.
     * @returns the optional simulacre actor object.
     */
    static simulacre(actor) {
        return new IncarnationsV5(actor).simulacre();
    }

    /**
     * @param actor The actor object which owns the items.
     * @param type  The type of items to get.
     * @returns pairs of embedded and world items of the specified type.
     */
    static items(actor, type) {
        const items = [];
        // Les objets qui n'appartiennent pas à la version du monde sont masqués (voir Version.appartient)
        for (let e of actor.items.filter(i => i.type === type && Version.appartient(i))) {
            const o = game.items.find(i => i.sid === e.sid);
            if (o != null) {
                items.push({embedded: e, original: o});
            }
        }
        return items;
    }

    /**
     * 
     * @param actor The actor object which owns the item. 
     * @param item  The embedded item object which is linked to a periode.
     * @return true if the linked periode is active.
     */
    static isActive(actor, item) {
        return new IncarnationsV5(actor).estActif(item);
    }

    /**
     * @param margin The margin of a successful roll.
     * @returns the part of the result sentence which gives the margin.
     */
    marginSentence(margin) {
        return margin !== 0 ? " avec une marge de " + margin : "";
    }

    /**
     * @param total      The dice total.
     * @param difficulty The difficulty of the roll.
     * @returns { success, fumble, critical, margin } of the roll.
     */
    static evaluate(total, difficulty) {
        const fail = total === 100 || (total > difficulty && total !== 1);
        return {
            success: !fail,
            fumble: AbstractFeature.isDouble(total) && fail,
            critical: AbstractFeature.isDouble(total) && !fail,
            margin: fail ? 0 : Math.floor(total / 10) + (difficulty > 100 ? Math.floor((difficulty - 100) / 10) : 0)
        };
    }

    /**
     * @param action   The action roll result. 
     * @param reaction The reaction roll result.
     * @returns best action according to the specified rolls.
     */
    static winner(action, reaction) {
        if (action.critical) {
            if (reaction.critical) {
                if (action.margin > reaction.margin) {
                    return Constants.ACTION;
                } else if (reaction.margin > action.margin) {
                    return Constants.REACTION;
                } else {
                    return Constants.TIE;
                }
            } else {
                return Constants.ACTION;
            }
        } else if (action.fumble) {
            if (reaction.fumble) {
                return Constants.TIE;
            } else {
                return Constants.REACTION;
            }
        } else if (action.success) {
            if (reaction.critical) {
                return Constants.REACTION;
            } else if (reaction.success) {
                if (action.margin > reaction.margin) {
                    return Constants.ACTION;
                } else if (reaction.margin > action.margin) {
                    return Constants.REACTION;
                } else {
                    return Constants.TIE;
                }
            } else {
                return Constants.ACTION;
            }
        } else {
            if (reaction.success) {
                return Constants.REACTION;
            } else if (reaction.fumble) {
                return Constants.ACTION;
            } else {
                return Constants.TIE;
            }
        }
    }

}