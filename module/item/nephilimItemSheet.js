import { NephilimItem } from "./nephilimItem.js"
import { NephilimMixinSheet } from "../common/nephilimSheetMixin.js";
import { ItemOptionsSelector } from "../../feature/core/itemOptionsSelector.js";
import { Version } from "../common/version.js";


export class NephilimItemSheet extends NephilimMixinSheet(foundry.applications.api.DocumentSheetV2) {

    /**
     * La version que montre une fiche propre à des règles, null pour une fiche commune ou une
     * fiche v5 (qui suit Version.decrite).
     */
    static VERSION = null;

    static get documentClass() {
        return NephilimItem;
    }

    static DEFAULT_OPTIONS = {
        classes: ["item"],
    }

    /**
     * Les dimensions d'ouverture de la fiche, [largeur, hauteur], PAR STYLE (le réglage
     * `styleItemSheet`). Chaque fiche déclare les siennes : une classe de fiche correspond à un
     * type ET une version de règles (voir Fiches), sa taille vit donc à côté du gabarit qu'elle
     * dimensionne. Une fiche commune (période, groupe) sert toutes les versions avec la même
     * taille. Celle-ci est le repli : une fiche qui n'en déclare pas, comme la fiche vide d'un
     * type sans fiche dans la version, ouvre une fenêtre viable plutôt que la fenêtre par défaut
     * de Foundry, qui ignore la mise en page du système.
     *
     * Repères mesurés lors du portage ashbury, à garder en tête en réglant :
     *   - trois colonnes ne tiennent pas sous 950 px (l'illustration de l'habitus tombait à
     *     77 px, le vécu embarqué à 27 px à 900) ;
     *   - 1220 convient aux fiches à trois colonnes, 1400 au métamorphe.
     */
    static TAILLES = {
        classique: [  850, 650 ],
        ashbury:   [ 1220, 720 ]
    };

    /**
     * @param style La valeur du réglage `styleItemSheet`.
     * @returns { width, height } prêt à être posé dans les options d'application.
     */
    static taille(style) {
        // Un style inconnu (réglage corrompu, style ajouté sans mettre les fiches à jour)
        // retombe sur `classique`, qui est le défaut du réglage lui-même.
        const [width, height] = this.TAILLES[style] ?? this.TAILLES.classique ?? NephilimItemSheet.TAILLES.classique;
        return { width, height };
    }

    /**
     * Pose la taille d'ouverture de la fiche (voir TAILLES) selon le style courant.
     *
     * Pourquoi ici : `static DEFAULT_OPTIONS` est evalue une seule fois, au
     * chargement de la classe, alors que `styleItemSheet` est un reglage
     * utilisateur qui peut changer a tout moment. La taille ne peut donc pas
     * etre statique. `_initializeApplicationOptions` est le point ou
     * ApplicationV2 fusionne les DEFAULT_OPTIONS de toute la chaine d'heritage
     * avec les options d'instance : c'est la derniere occasion d'intervenir
     * avant que la fenetre ne soit dimensionnee, et la premiere ou l'on
     * connaisse le document.
     *
     * ATTENTION : on lit `options.document` et NON `this.document`. La methode
     * est appelee depuis le constructeur d'ApplicationV2, donc AVANT que
     * DocumentSheetV2 n'ait affecte son champ prive : `this.document` y est
     * encore indefini.
     *
     * La taille calculee ecrase tout `position` heriter des DEFAULT_OPTIONS,
     * puisque la fusion a deja eu lieu. Les feuilles n'ont donc plus a en
     * declarer que leurs TAILLES.
     *
     * @override
     */
    _initializeApplicationOptions(options) {
        const merged = super._initializeApplicationOptions(options);
        if (options.document?.type != null) {
            const style = game.settings.get('neph5e', 'styleItemSheet');
            merged.position = Object.assign({}, merged.position, this.constructor.taille(style));
        }
        return merged;
    }

    /**
     * @constructor
     * @param  {...any} args
     */
    constructor(...args) {
        super(...args);
        this.embeddedData = {};
    }

    /**
     * Fenêtre de configuration des fiches d'item (choix du style). Sa présence
     * fait apparaître l'engrenage dans la barre de titre (via setupable du mixin).
     * @override
     */
    get optionsSelector() {
        return ItemOptionsSelector;
    }

    /**
     * Réinitialise le contexte embarqué à la fermeture. Foundry met en cache une
     * seule fiche par document ; sans ce reset, embeddedData resterait "collé" d'une
     * ouverture à l'autre et fausserait la détection openedFromActor.
     * @override
     */
    async _onClose(options) {
        await super._onClose(options);
        this.embeddedData = {};
    }

    /**
     * Realigns an illustration left behind by the field which drives it, before
     * the context is built so that the sheet shows the right one from its first
     * paint. Concerns the types listed in NephilimItem.illustrations only.
     *
     * render: false is essential — the update happens during a render, and
     * letting it queue another one would loop. It is harmless here: the context
     * is built after this call and therefore reads the corrected value.
     */
    async alignIllustration() {

        const document = this.document;
        const illustration = document.illustration;
        if (illustration == null) {
            return;
        }

        // Nothing to write on a locked compendium or without update permission:
        // a player simply consulting the sheet must not trigger a failed update.
        if (document.pack != null && game.packs.get(document.pack)?.locked === true) {
            return;
        }
        if (document.canUserModify(game.user, 'update') === false) {
            return;
        }

        const outdated = illustration.outdated(
            Version.data(document)[illustration.field],
            document.system.illustration);

        if (outdated == null) {
            return;
        }

        await document.update({ 'system.illustration': outdated }, { render: false });

    }

    /**
     * @override
     */
    async _prepareContext(options) {
        await this.alignIllustration();
        const context = await super._prepareContext(options);
        context.id = null;
        // Le style, pour les gabarits partagés qui ne sont pas déclinés par style.
        context.style = game.settings.get('neph5e', 'styleItemSheet');
        foundry.utils.mergeObject(context, this.embeddedData);
        foundry.utils.mergeObject(context, this.getOriginalData());
        return context;
    }

    _configureRenderParts(options) {
        const parts = super._configureRenderParts(options);
        const style = game.settings.get('neph5e', 'styleItemSheet');

        // Une version que le modèle ne décrit pas encore n'a aucun champ : plutôt que de
        // laisser chaque fiche masquer ses blocs un à un, on en rend une autre, qui garde
        // l'en-tête et annonce qu'il n'y a rien à montrer. Un seul endroit pour trente-cinq
        // types, et rien à défaire le jour où la version sera décrite. Une fiche propre à une
        // version (VERSION) s'affiche toujours dans la sienne, même si tous ses champs sont
        // encore vides, et jamais dans une autre.
        const propre = this.constructor.VERSION;
        const montree = propre != null ? this.version === propre : Version.decrite(this.document, this.version);
        if (!montree) {
            parts.main.template = `systems/neph5e/templates/version-vide.html`;
            return parts;
        }

        // remplace le suffixe du template par le style choisi
        parts.main.template = parts.main.template.replace(/\.html$/, `-${style}.html`);
        return parts;
    }

    /**
     * @override
     */
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.element.classList.add(`item-${this.document.type}`);
    }

    /**
     * Applique sur la fenêtre le skin correspondant au Ka de l'item.
     *
     * Retire TOUTE classe skin-* présente avant d'ajouter la nouvelle, quelle
     * que soit son origine : balayer une liste figée laissait derrière lui les
     * valeurs absentes de cette liste (skin-luneNoire et skin-choix pour un
     * sort, skin-choix pour une invocation) et les classes s'accumulaient.
     *
     * @param element La valeur de system.element, ou null pour ne rien poser.
     */
    applySkin(element) {
        this.element.classList.remove(
            ...[...this.element.classList].filter(c => c.startsWith('skin-')));
        if (element) this.element.classList.add(`skin-${element}`);
    }

    /**
     * @returns the data from the original item.
     */
    getOriginalData() {
        return {}; 
    }

    /**
     * @param data The data of the embedded item to set.
     * @returns the instance.
     */
    withEmbeddedData(data) {
        this.embeddedData = data; 
        return this;
    }

}