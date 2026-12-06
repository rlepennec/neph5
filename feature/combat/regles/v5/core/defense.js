import { AbstractCombatFeature } from "./abstractCombatFeature.js";
import { Version } from "../../../../../module/common/version.js";
import { IncarnationsV5 } from "../../../../incarnation/regles/v5/incarnations.js";
import { ActionDataBuilder } from "../../../../core/regles/v5/actionDataBuilder.js";
import { ActiveEffects } from "../../../../core/regles/v5/effects.js";
import { Constants } from "../../../../../module/common/regles/v5/constants.js";
import { Bloquer } from "../manoeuver/bloquer.js";
import { Combat } from "./combat.js";
import { CombatHistory } from "./combatHistory.js";
import { Combatants } from "./combatants.js";
import { Contrer } from "../manoeuver/contrer.js";
import { Controler } from "../manoeuver/controler.js";
import { DefenseDialog } from "./defenseDialog.js";
import { Desarmer } from "../manoeuver/desarmer.js";
import { Elaboree } from "../manoeuver/elaboree.js";
import { Esquiver } from "../manoeuver/esquiver.js";
import { Excedent } from "./excedent.js";
import { Eviter } from "../manoeuver/eviter.js";
import { Fuir } from "../manoeuver/fuir.js";
import { Immobiliser } from "../manoeuver/immobiliser.js";
import { Health } from "../../../../core/regles/v5/health.js";
import { ManoeuverBuilder } from "../manoeuver/manoeuverBuilder.js";
import { ManoeuverPool } from "../manoeuver/manoeuverPool.js";
import { NephilimChat } from "../../../../../module/common/regles/v5/chat.js";
import { Parer } from "../manoeuver/parer.js";

export class Defense extends AbstractCombatFeature {

    /**
     * Constructor.
     * @param actor   The actor object which performs the defense action.
     * @param attack  The initial attack, purpose of the action.             
     * @param result  The result of the initial action, defined by:
     *  success   : A boolean
     *  critical  : A boolean
     *  fumble    : A boolean
     *  margin    : An integer
     */
    constructor(actor, attack, result) {
        super(actor);
        this.result = result;
        this.attack = attack;
        this.weapon = this.weapon();
        this.effects = ActiveEffects.effectsOf(actor, attack.attacker);
        this.setManoeuver(Eviter.ID);
    }

    /**
     * @Override
     */
    get title() {
        return 'Jet de défense';
    }

    /**
     * @Override
     */
    get sentence() {
        return 'NEPHILIM.tenteSelfDefense';
    }

    /**
     * @Override
     */
    get data() {
        return new ActionDataBuilder(this)
            .withItem(this.attack)
            .withType(Constants.REACTION)
            .withImage("systems/neph5e/assets/icons/defense.webp")
            .withBase(this.baseName, this.degre)
            .withBlessures(Constants.PHYSICAL)
            .withManoeuvers(this.noDefenseThisRound ? new ManoeuverPool() : Defense.manoeuvers().against(this.attack))
            // Celles de la manœuvre retenue : aux défenses suivantes du round, Éviter peut ne
            // plus être proposée (voir defenseToPerform), et la liste n'offre alors qu'un choix.
            .withApproches(this.approches(this.manoeuver?.id ?? this.defaultApproche))
            .withWeapon(this.weapon)
            .withAttack(this.attackModifier())
            .withNextDefense({modifier: this.nextDefenseMalus})
            .export();
    }

    /**
     * @returns le modificateur de défense imposé par l'attaque : celui de sa manœuvre, plus
     *          le malus choisi par l'attaquant sur sa marge au-delà de 10 (-10 % par degré).
     */
    attackModifier() {
        const manoeuver = this.attack.defenseModifier();
        const malus = -10 * (this.result?.excedent?.malus ?? 0);
        if (malus === 0) {
            return manoeuver;
        }
        return {
            name: manoeuver == null ? "Marge de l'attaquant" : manoeuver.name + " et marge de l'attaquant",
            modifier: (manoeuver?.modifier ?? 0) + malus
        };
    }

    /**
     * @returns l'impact de l'attaque, modifié des degrés de dommages choisis par l'attaquant
     *          (en plus) et par le défenseur (en moins) sur leurs marges au-delà de 10.
     */
    impactFinal() {
        return AbstractCombatFeature.toInt(this.attack.impact)
            + (this.result?.excedent?.dommages ?? 0)
            - (this.excedent?.dommages ?? 0);
    }

    /**
     * @Override
     */
    get defaultApproche() {
        return Eviter.ID;
    }

    /**
     * @returns true si l'acteur a déjà joué ce round une manœuvre qui interdit toute
     *          défense (AbstractManoeuver.noDefense — ex: Force, Rapide). Dans ce cas
     *          aucune manœuvre de défense n'est proposée : defenseToPerform() applique
     *          alors les dégâts automatiquement, sans fenêtre, comme pour toute liste
     *          de manœuvres vide.
     */
    get noDefenseThisRound() {
        return this.history.some(e => ManoeuverBuilder.create(e.manoeuver)?.noDefense === true);
    }

    /**
     * @returns le malus cumulatif hérité de chaque défense déjà jouée ce round — la première
     *          défense du round n'en hérite d'aucun (historique vide), chaque défense
     *          ultérieure porte la somme des nextDefenseModifier de celles jouées avant elle.
     *          Élaborée fixe le sien à 0 : l'utiliser ne pénalise donc pas ce qui suit (mais
     *          verrouille tout de même le round par ailleurs — voir AbstractManoeuver).
     */
    get nextDefenseMalus() {
        return this.history
            .filter(e => e.family === Constants.DODGE || e.family === Constants.PARADE)
            .reduce((sum, e) => sum + AbstractCombatFeature.toInt(e.nextDefenseModifier), 0);
    }

    /**
     * @returns the name of the base.
     */
    get baseName() {
        // competenceUsed répond déjà pour tous les cas : « Menace » pour un figurant, la
        // compétence d'esquive ou de lutte d'une figure selon la famille de la manœuvre,
        // celle de l'arme pour une parade, et « non défini » quand la fiche ne la renseigne
        // pas. Le double switch qui se trouvait ici refaisait ce tri à sa façon, et son
        // case 'figure' n'avait pas de sortie : une figure défendant avec une manœuvre
        // d'une autre famille — une prise, par exemple — tombait dans le case 'figurant'
        // et se voyait annoncer « Menace ».
        return this.manoeuver.competenceUsed(this.actor, this.weapon)?.name
            ?? game.i18n.localize("NEPHILIM.nonDefini");
    }

    /**
     * @Override
     */
    get degre() {
        const item = this.manoeuver?.competenceUsed(this.actor, this.weapon);
        return new Combat(this.actor).degreOf(item);
    }

    /**
     * @Override
     */
    manoeuverModifier(parameters) {
        const manoeuver = ManoeuverBuilder.create(parameters?.manoeuver, this);
        const shot = parameters?.shot == null ? null : parameters.shot - 1;
        return AbstractCombatFeature.toInt(manoeuver?.defense?.modifier) +
               AbstractCombatFeature.toInt(shot == null || manoeuver?.shots == null ? null : manoeuver.shots[shot]);
    }

    /**
     * @Override
     */
    weaponModifier(weapon) {
        return weapon == null ? 0 : AbstractCombatFeature.toInt(Version.data(weapon).defense * 10);
    }

    /**
     * @Override
     */
    async initializeRoll() {
        // [V14] render() est asynchrone : sans await, initializeRoll() rendait la main
        // avant que la fenetre existe. Le hook d'opposition enchainait alors sur le
        // retrait du drapeau pendant que le rendu courait encore.
        await new DefenseDialog(this.actor, this)
            .withTitle(this.title)
            .withTemplate("systems/neph5e/feature/combat/regles/v5/core/defense.hbs")
            .withData(this.data)
            .render(true);
    }

    /**
     * Réaction jouée sans dé : perdue d'avance face à une attaque qui a réussi, donc le coup
     * touche. Seule l'absorption de la manœuvre joue encore, à sa charge de l'appliquer
     * (voir Eviter.resolveDefense).
     */
    static get AUTOMATIQUE() {
        return { roll: null, opposed: true, success: false, critical: false, fumble: false, margin: 0 };
    }

    /**
     * @Overrides
     * Une manœuvre automatique (Éviter) se résout sans jet : on enchaîne directement sur
     * l'application du résultat.
     */
    async roll(parameters) {
        this.setManoeuver(parameters.manoeuver);
        if (this.manoeuver?.automatic === true) {
            await this.apply(Defense.AUTOMATIQUE);
            return;
        }
        await super.roll(parameters);
    }

    /**
     * @Overrides
     */
    async apply(result) {

        // Marge du défenseur supérieure à 10 : il répartit ses degrés entre réduction des
        // dommages et malus sur l'attaque, qui est alors recalculée avec le même dé avant
        // de désigner le vainqueur. Contrôler ne réduit aucun dommage (Se libérer n'en inflige
        // pas) : tous ses degrés vont au malus, sans fenêtre.
        const points = Excedent.points(result);
        if (points > 0) {
            this.excedent = this.manoeuver?.id === Controler.ID
                ? { dommages: 0, malus: points }
                : await Excedent.repartir(this.actor, points, Excedent.DEFENSE);
            this.result = Excedent.penaliser(this.result, this.excedent.malus);
        }

        // Process the opposition roll. Mémorisé sur l'instance : une manœuvre peut différer
        // l'application des dégâts (Contrer ouvre une contre-attaque et ne conclut qu'une
        // fois ce second jet effectué), applyDamages en a alors encore besoin.
        this.winner = AbstractCombatFeature.winner(this.result, result);

        // Determine manoeuver absorption
        const absorption = this.winner !== Constants.ACTION ? this.manoeuver.absorption : null;

        // Display result in chat
        await new NephilimChat(this.actor)
            .withTemplate("systems/neph5e/feature/core/regles/v5/chat.hbs")
            .withData({
                actor: this.actor,
                richSentence: this.sentenceOf(this.winner),
                img: this.attack.actor.img,
                total: result.roll?._total,
                detailsJet: result.details,
                effects : this.effectsOf(this.winner),
                // Les blessures sont annoncées une fois appliquées (voir Health) : l'absorption
                // ne s'affiche que si le MJ applique lui-même les dégâts du défenseur.
                absorption: Version.data(this.actor).options?.degatAutomatique === true ? null : absorption
            })
            .withRoll(result.roll)
            .create();

        // La manœuvre décide de la suite : dégâts appliqués aussitôt par défaut.
        await this.manoeuver.resolveDefense(this, this.winner);
        await Health.applyEffectsOn(this.actor.regles.tokenOf?.id, this.attack.actor.id, this.winner, this.attack.manoeuver);

        // Record the maneuvers played by both combatants
        await CombatHistory.record(this.attack.actor, this.attack.manoeuver, this.actor);
        await CombatHistory.record(this.actor, this.manoeuver, this.attack.actor);

        // Une manœuvre de sortie réussie (Fuir) retire son combattant du combat. En dernier :
        // la chronologie ci-dessus passe par le combattant, qui n'existera plus après.
        if (this.winner !== Constants.ACTION && this.manoeuver.leaveCombat === true) {
            await Combatants.leave(this.actor);
        }

    }

    /**
     * @param winner The winner of the opposed action.
     * @returns the result sentence, rédigée par la manœuvre de défense jouée.
     */
    sentenceOf(winner) {
        // Contre une prise, la phrase dit l'issue de la prise, quelle que soit la défense.
        if (this.attack.manoeuver?.id === Immobiliser.ID) {
            return (winner === Constants.ACTION
                ? " ne parvient pas à empêcher l'immobilisation de "
                : " parvient à empêcher l'immobilisation de ") + this.attack.actor.name;
        }
        return this.manoeuver.defenseSentenceOf(winner);
    }

    /**
     * @returns the sentence if a manoeuver effect occurs, null if none.
     */
    effectsOf(winner) {
        if (winner !== Constants.ACTION) {
            return null;
        }
        // Tous les effets n'annoncent pas quelque chose : sans phrase, rien à afficher.
        const sentence = ManoeuverBuilder.create(this.attack.manoeuver.id)?.effect?.sentence;
        if (sentence == null) {
            return null;
        }
        return game.i18n.localize(sentence).replaceAll("${actor}", this.actor.name);
    }

    /**
     * @returns l'arme avec laquelle le combattant se défend de cette attaque-ci, null s'il n'a
     *          rien qui convienne. C'est elle qui donne la compétence du jet et son
     *          modificateur de défense, et qui ouvre les manœuvres exigeant une arme.
     *
     *          Face à une arme lancée ou à un tir, seul un bouclier — une arme de mêlée
     *          marquée « blocages autorisés » — arrête quelque chose : on n'oppose ni son épée
     *          ni son poing à un javelot ou à une flèche.
     *
     *          Face au reste, l'arme mise en position de parade s'il y en a une, sinon celle
     *          qu'il a simplement en main : on pare avec son épée même quand on s'en sert pour
     *          attaquer.
     */
    weapon() {
        const used = new IncarnationsV5(this.actor).equipements('arme').filter(i => Version.data(i).used === true);
        switch (this.attack.manoeuver.family) {
            case Constants.THROW:
            case Constants.FIRE:
                return used.find(i => Version.data(i).blocage === true) ?? null;
            default:
                return used.find(i => Version.data(i).parade === true)
                    ?? used.find(i => Version.data(i).type === Constants.MELEE || Version.data(i).type === Constants.NATURELLE)
                    ?? null;
        }
    }

    /**
     * Applique au défenseur les dégâts de l'attaque initiale.
     * @param absorption L'absorption à appliquer : {modifier: x} amortit, {fix: x} annule
     *                   tout dégât, null n'amortit rien.
     */
    async applyDamages(absorption) {
        await Health.applyDamagesOn(this.actor.regles.tokenOf?.id, this.impactFinal(), true, this.attack.weapon, absorption, this.winner, this.attack.manoeuver, this.result.critical, this.attack.actor?.id);
    }

    /**
     * @return the instance if a defense can be performed, otherswise apply damage and return null.
     */
    async defenseToPerform() {

        // No manoeuver possible, apply dammages automaticaly
        const manoeuvers = Object.keys(this.data.manoeuvers);
        if (manoeuvers.length === 0) {
            if (this.result.success) {
                await Health.applyDamagesOn(this.actor.regles.tokenOf?.id, this.impactFinal(), true, this.attack.weapon, null, Constants.ACTION, this.attack.manoeuver, this.result.critical, this.attack.actor?.id);
                await Health.applyEffectsOn(this.actor.regles.tokenOf?.id, this.attack.actor.id, Constants.ACTION, this.attack.manoeuver);
                await CombatHistory.record(this.attack.actor, this.attack.manoeuver, this.actor);
            }
            return null;
        }

        // Éviter, la défense par défaut, n'est proposée que face à un coup : le dialogue
        // s'ouvre sinon sur la première réellement disponible, base et difficulté comprises.
        if (!manoeuvers.includes(this.manoeuver.id)) {
            this.setManoeuver(manoeuvers[0]);
        }

        return this;

    }

    /**
     * @returns the defense manoeuvers.
     */
    static manoeuvers() {
        return new ManoeuverPool()
            .withManoeuver(Bloquer.ID)
            .withManoeuver(Contrer.ID)
            .withManoeuver(Controler.ID)
            .withManoeuver(Desarmer.ID)
            .withManoeuver(Elaboree.ID)
            .withManoeuver(Esquiver.ID)
            .withManoeuver(Eviter.ID)
            .withManoeuver(Fuir.ID)
            .withManoeuver(Parer.ID);
    }

}