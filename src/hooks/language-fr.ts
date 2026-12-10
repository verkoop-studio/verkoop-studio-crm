/*
 * French for the interface, keyed on the English text node. The translator reads Dutch strings
 * back into English first, so one table covers both.
 *
 * Register: "vous", short sentences, plain professional French for small businesses in Belgium
 * and France. Product names stay as they are. "Lead" and "pipeline" stay, as French CRMs use them.
 */
export const FR: Record<string, string> = {
  /* ── Auth: signing in ────────────────────────────────────────────────── */
  "Sign in": "Se connecter",
  "Sign in | Sales": "Connexion | Sales",
  "Signing in…": "Connexion…",
  "Welcome back": "Bon retour",
  "Welcome back.": "Bon retour.",
  "Sign in to your companies and leads.": "Connectez-vous à vos entreprises et à vos leads.",
  "Sign in to the Verkoop Studio sales workspace.":
    "Connectez-vous à l'espace commercial Verkoop Studio.",
  "Continue with Google": "Continuer avec Google",
  or: "ou",
  "Full name": "Nom complet",
  "Work email": "E-mail professionnel",
  Password: "Mot de passe",
  "Your password": "Votre mot de passe",
  "Show password": "Afficher le mot de passe",
  "Hide password": "Masquer le mot de passe",
  "Forgot it?": "Oublié ?",
  "Forgot your password?": "Mot de passe oublié ?",
  "Reset your password": "Réinitialiser votre mot de passe",
  "We send a link to your email.": "Nous envoyons un lien à votre adresse e-mail.",
  "Send reset link": "Envoyer le lien",
  "Check your inbox": "Consultez votre boîte de réception",
  "We sent a link to": "Nous avons envoyé un lien à",
  ". It lets you choose a new password.": ". Il vous permet de choisir un nouveau mot de passe.",
  "Back to sign in": "Retour à la connexion",
  "Enter your work email first.": "Saisissez d'abord votre e-mail professionnel.",
  "Put your work email in first, then press Forgot it.":
    "Saisissez d'abord votre e-mail professionnel, puis cliquez sur Oublié.",
  "Check your email. The link in it lets you choose a new password.":
    "Consultez vos e-mails. Le lien qu'il contient vous permet de choisir un nouveau mot de passe.",
  "Invalid login credentials": "Identifiants de connexion invalides",
  "That email and password don't match.": "Cet e-mail et ce mot de passe ne correspondent pas.",
  "Could not load sign-in providers": "Impossible de charger les modes de connexion",
  "Google sign-in failed. Try email instead.":
    "La connexion avec Google a échoué. Essayez plutôt avec votre e-mail.",
  "Google sign-in failed. Try your email instead.":
    "La connexion avec Google a échoué. Essayez plutôt avec votre e-mail.",
  "Google sign-in failed. Use your email instead.":
    "La connexion avec Google a échoué. Utilisez plutôt votre e-mail.",
  "Opening your workspace": "Ouverture de votre espace de travail",
  "Invited by your team? Open the link in the invitation. It puts you straight into the right company.":
    "Invité par votre équipe ? Ouvrez le lien de l'invitation. Il vous mène directement dans la bonne entreprise.",
  "Your team uses Sales? Ask them for an account":
    "Votre équipe utilise Sales ? Demandez-lui un compte",
  "Nobody at your company uses it yet?": "Personne ne l'utilise encore dans votre entreprise ?",
  "Nobody here uses it yet?": "Personne ici ne l'utilise encore ?",
  "Ask them for an account": "Demandez-leur un compte",
  "You only see the companies you were given access to. Switching between them never mixes their leads.":
    "Vous ne voyez que les entreprises auxquelles vous avez accès. Passer de l'une à l'autre ne mélange jamais leurs leads.",
  "This workspace is still being set up": "Cet espace de travail est encore en cours de configuration",
  "No database is configured for this build, so there is nothing to sign in to yet. Once it is connected, this is where you come in.":
    "Aucune base de données n'est configurée pour cette version : il n'y a donc encore rien à quoi se connecter. Une fois la connexion faite, c'est ici que vous entrerez.",
  "Already have an account?": "Déjà un compte ?",
  "I already have an account": "J'ai déjà un compte",
  "No access yet?": "Pas encore d'accès ?",
  "Create my account": "Créer mon compte",
  "Create an account": "Créer un compte",
  "No account yet? Create one to start logging your outreach.":
    "Pas encore de compte ? Créez-en un pour commencer à enregistrer vos prises de contact.",
  "Account created. Check your email to confirm, then sign in.":
    "Compte créé. Confirmez via votre e-mail, puis connectez-vous.",
  "New accounts start as Sales rep. A team leader can change your role later.":
    "Les nouveaux comptes commencent comme commercial. Un chef d'équipe peut modifier votre rôle plus tard.",
  "New accounts need admin approval before they can enter.":
    "Les nouveaux comptes doivent être approuvés par un administrateur avant de pouvoir entrer.",

  // The sign-in side panel and the older landing copy.
  "Your next deal starts here": "Votre prochaine affaire commence ici",
  "Manage your contacts and incoming leads in one shared sales workspace.":
    "Gérez vos contacts et vos leads entrants dans un espace commercial partagé.",
  "Sales workspace": "Espace commercial",
  "Welcome to the sales hub": "Bienvenue dans l'espace commercial",
  "Open the sales hub": "Ouvrir l'espace commercial",
  "Sales program · groups · events · corporate":
    "Programme commercial · groupes · événements · entreprises",
  "Email outreach": "Prospection par e-mail",
  "Ads & inbound": "Publicités et demandes entrantes",
  "Manual CSV upload": "Import CSV manuel",
  "Ownership & priority": "Responsable et priorité",
  "Small, sharp dashboard": "Un tableau de bord simple et clair",
  "Connection requests, InMails and replies logged per contact.":
    "Demandes de connexion, InMails et réponses enregistrées par contact.",
  "Route ad leads to an owner with campaign attribution.":
    "Attribuez les leads publicitaires à un responsable, avec leur campagne.",
  "Any export, mapped to your fields in a few clicks.":
    "N'importe quel export, associé à vos champs en quelques clics.",
  "Team leaders instantly see who already has an account.":
    "Les chefs d'équipe voient tout de suite qui gère déjà un compte.",
  "Pipeline value, channel mix and win rate at a glance.":
    "Valeur du pipeline, répartition des canaux et taux de réussite en un coup d'œil.",
  "Channels, progress and results at a glance.":
    "Canaux, progression et résultats en un coup d'œil.",
  "Email, LinkedIn, ads and plain cold calling all land in the same shared lead database — with the full outreach journey, importance scoring, CSV uploads and team ownership so nobody works the same company twice.":
    "L'e-mail, LinkedIn, les publicités et la prospection téléphonique arrivent dans la même base de leads partagée, avec tout l'historique des contacts, la priorité, les imports CSV et un responsable par compte, pour que personne ne contacte deux fois la même entreprise.",
  "Email, LinkedIn and ads all land in the same shared lead database — with the full outreach journey, importance scoring, CSV uploads and team ownership so nobody works the same company twice.":
    "L'e-mail, LinkedIn et les publicités arrivent dans la même base de leads partagée, avec tout l'historique des contacts, la priorité, les imports CSV et un responsable par compte, pour que personne ne contacte deux fois la même entreprise.",
  "From first hello to closed deal.": "Du premier contact à l'affaire signée.",
  "A form on your site, at 23:40": "Un formulaire sur votre site, à 23 h 40",
  "lands in New, with the campaign it came from": "arrive dans Nouveau, avec sa campagne d'origine",
  "You call them on Tuesday": "Vous les appelez mardi",
  "logged in one tap, the follow-up clock resets":
    "enregistré en un geste, le compteur de relance repart à zéro",
  "The quote goes out": "Le devis part",
  "the file lives on the lead, not in your mailbox":
    "le fichier reste sur le lead, pas dans votre boîte mail",
  "Won, and the deal has a value": "Gagné, et l'affaire a une valeur",
  "Every lead, followed to": "Chaque lead, suivi jusqu'à",
  "the sale.": "la vente.",
  "Leads from your website, calls and campaigns in one list, each with its next step, until it is won.":
    "Les leads de votre site, de vos appels et de vos campagnes dans une seule liste, chacun avec sa prochaine étape, jusqu'à la vente.",
  "What Sales shows": "Ce que Sales affiche",
  "Every lead followed": "Chaque lead suivi",
  "Nothing forgotten": "Rien d'oublié",
  "Leads from": "Leads venant de",
  "Came in": "Arrivé",
  Organic: "Organique",
  "Website form": "Formulaire du site",
  "Quote for a kitchen": "Devis pour une cuisine",
  "First call": "Premier appel",
  "Visit booked": "Visite planifiée",
  Proposal: "Proposition",
  "€24.500 sent": "24 500 €, envoyée",
  "Three touches, twelve days": "Trois contacts, douze jours",

  /* ── Auth: asking for an account ─────────────────────────────────────── */
  "Ask for an account | Sales": "Demander un compte | Sales",
  "Ask for an account": "Demander un compte",
  "Ask for an account.": "Demandez un compte.",
  "Accounts are given out by your own team.": "Les comptes sont attribués par votre propre équipe.",
  "Accounts are given out by your own team. Ask, and an admin at your company approves it.":
    "Les comptes sont attribués par votre propre équipe. Faites la demande et un administrateur de votre entreprise l'approuve.",
  "Nobody buys a seat here and nobody signs up into an empty workspace. You ask, an admin at your company says yes, and you land in their leads with the access they gave you.":
    "Ici, personne n'achète de licence et personne ne s'inscrit dans un espace vide. Vous faites la demande, un administrateur de votre entreprise accepte, et vous arrivez dans ses leads avec les accès qu'il vous a donnés.",
  "You send this": "Vous envoyez ceci",
  "name, work email, a password you choose": "nom, e-mail professionnel, un mot de passe de votre choix",
  "An admin sees it in Settings": "Un administrateur la voit dans Paramètres",
  "they approve it and pick what you may do": "il l'approuve et choisit ce que vous pouvez faire",
  "You get an email and sign in": "Vous recevez un e-mail et vous vous connectez",
  "straight into their leads, nothing to set up": "directement dans leurs leads, rien à configurer",
  "Already been sent an invitation? Open the link in that email instead. It skips all of this and puts you straight into the right company.":
    "Vous avez déjà reçu une invitation ? Ouvrez plutôt le lien de cet e-mail. Il vous évite tout ceci et vous mène directement dans la bonne entreprise.",
  "Invited by your team? Open the link in the invitation instead. It puts you straight into the right company.":
    "Invité par votre équipe ? Ouvrez plutôt le lien de l'invitation. Il vous mène directement dans la bonne entreprise.",
  "An admin at your company approves it. We email you when they do.":
    "Un administrateur de votre entreprise l'approuve. Nous vous prévenons par e-mail dès que c'est fait.",
  "Use your work address, so the admin recognises you.":
    "Utilisez votre adresse professionnelle, pour que l'administrateur vous reconnaisse.",
  "Ask with Google": "Demander avec Google",
  "Your name": "Votre nom",
  "Your full name": "Votre nom complet",
  "Enter your name.": "Saisissez votre nom.",
  "Enter your work email.": "Saisissez votre e-mail professionnel.",
  "At least 15 characters": "Au moins 15 caractères",
  "We match the domain to a company, so an admin there gets the request.":
    "Nous associons le domaine à une entreprise, pour qu'un de ses administrateurs reçoive la demande.",
  "We match the domain to your company, so its admin gets the request.":
    "Nous associons le domaine à votre entreprise, pour que son administrateur reçoive la demande.",
  "Send my request": "Envoyer ma demande",
  "Send request": "Envoyer la demande",
  "You cannot sign in until someone approves this. We will email you the moment they do, usually the same day.":
    "Vous ne pourrez pas vous connecter avant qu'une personne approuve la demande. Nous vous envoyons un e-mail dès que c'est fait, généralement le jour même.",
  "Set it up yourself": "Configurez-le vous-même",
  "Your request has been sent.": "Votre demande a été envoyée.",
  "Account created. Confirm it from your email, then come back and sign in.":
    "Compte créé. Confirmez-le depuis votre e-mail, puis revenez vous connecter.",
  "Account created. Confirm it from your email, then sign in.":
    "Compte créé. Confirmez-le depuis votre e-mail, puis connectez-vous.",
  "Not taking requests yet": "Pas encore de demandes possibles",
  "No database is configured for this build, so there is nobody to send a request to.":
    "Aucune base de données n'est configurée pour cette version : il n'y a donc personne à qui envoyer une demande.",
  Good: "Bon",
  Strong: "Solide",
  "Too short": "Trop court",
  "Use at least 12 characters.": "Utilisez au moins 12 caractères.",

  /* ── Auth: waiting for approval ──────────────────────────────────────── */
  "Account pending approval | Sales CRM": "Compte en attente d'approbation | Sales CRM",
  "Your account request is pending administrator approval.":
    "Votre demande de compte attend l'approbation d'un administrateur.",
  "Your account request has been sent": "Votre demande de compte a été envoyée",
  "Waiting for approval": "En attente d'approbation",
  "Your account request was not approved. Contact the administrator.":
    "Votre demande de compte n'a pas été approuvée. Contactez l'administrateur.",
  "Your request has been sent. You will get access when the administrator approves your account.":
    "Votre demande a été envoyée. Vous aurez accès dès que l'administrateur aura approuvé votre compte.",
  Sent: "Envoyée",
  "Your request is in.": "Votre demande est bien arrivée.",
  "An admin reviews it": "Un administrateur l'examine",
  "Someone at your company approves it.": "Quelqu'un de votre entreprise l'approuve.",
  "You get in": "Vous accédez à l'espace",
  "This page opens your workspace by itself.": "Cette page ouvre votre espace de travail automatiquement.",
  "Checking your request": "Vérification de votre demande",
  "An admin at your company did not approve this account. Ask them directly.":
    "Un administrateur de votre entreprise n'a pas approuvé ce compte. Contactez-le directement.",
  "Your request is with an admin at your company.":
    "Votre demande est entre les mains d'un administrateur de votre entreprise.",
  "Your request": "Votre demande",
  "We check every 30 seconds.": "Nous vérifions toutes les 30 secondes.",
  "Checking…": "Vérification…",
  "Check now": "Vérifier maintenant",

  /* ── Auth: a new password ────────────────────────────────────────────── */
  "Choose a new password | Sales": "Choisir un nouveau mot de passe | Sales",
  "Choose a new password": "Choisissez un nouveau mot de passe",
  "Choose a new password.": "Choisissez un nouveau mot de passe.",
  "New password": "Nouveau mot de passe",
  "Checking your link": "Vérification de votre lien",
  "We sent a new link to": "Nous avons envoyé un nouveau lien à",
  "This link has expired": "Ce lien a expiré",
  "It was already used or is too old. We can send you a new one.":
    "Il a déjà été utilisé ou il est trop ancien. Nous pouvons vous en envoyer un nouveau.",
  "Use one you don't use anywhere else. You stay signed in.":
    "Choisissez-en un que vous n'utilisez nulle part ailleurs. Vous restez connecté.",
  "Pick something you have not used anywhere else. You stay signed in afterwards.":
    "Choisissez un mot de passe que vous n'utilisez nulle part ailleurs. Vous restez connecté ensuite.",
  "This link has expired or was already used. Ask for a new one from the sign-in page.":
    "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau depuis la page de connexion.",
  "Send a new link": "Envoyer un nouveau lien",
  "Save password": "Enregistrer le mot de passe",
  "Save it and go in": "Enregistrer et entrer",
  "Back to signing in": "Retour à la connexion",
  "New password saved.": "Nouveau mot de passe enregistré.",

  /* ── Auth: accepting an invitation ───────────────────────────────────── */
  "Accept invitation | Sales CRM": "Accepter l'invitation | Sales CRM",
  "Accept invitation": "Accepter l'invitation",
  "Accept your invitation": "Acceptez votre invitation",
  "Opening your invitation": "Ouverture de votre invitation",
  "invited you": "vous a invité",
  "You're invited": "Vous êtes invité",
  // "{name} invited you to {company} as {role}." arrives as separate text nodes.
  "Accepting switches to the invited account.": "Accepter vous fait passer au compte invité.",
  "Your other companies stay available.": "Vos autres entreprises restent accessibles.",
  "Repeat password": "Répétez le mot de passe",
  "Use a different account": "Utiliser un autre compte",
  "Joining…": "Accès en cours…",
  "You're in": "Vous y êtes",
  "You joined the team.": "Vous avez rejoint l'équipe.",
  "Start here": "Commencez ici",
  "This link is incomplete": "Ce lien est incomplet",
  "Not set up yet": "Pas encore configuré",
  "Open the full link from your invitation email.":
    "Ouvrez le lien complet depuis l'e-mail d'invitation.",
  "This workspace has no database yet. Contact your admin.":
    "Cet espace de travail n'a pas encore de base de données. Contactez votre administrateur.",
  "Choose a password to accept.": "Choisissez un mot de passe pour accepter.",
  "Sign in with the email the invitation was sent to.":
    "Connectez-vous avec l'adresse e-mail qui a reçu l'invitation.",
  "This link is personal. Don't forward it.": "Ce lien est personnel. Ne le transférez pas.",
  "The passwords don't match.": "Les mots de passe ne correspondent pas.",
  "Enter the email the invitation was sent to.":
    "Saisissez l'adresse e-mail à laquelle l'invitation a été envoyée.",
  "Enter your password.": "Saisissez votre mot de passe.",
  "Sign in again.": "Reconnectez-vous.",
  "The invitation couldn't be accepted. Try again.":
    "L'invitation n'a pas pu être acceptée. Réessayez.",
  "Use at least 12 characters and type the same password twice.":
    "Utilisez au moins 12 caractères et saisissez deux fois le même mot de passe.",
  "The connection dropped. Open the same link again.":
    "La connexion a été interrompue. Ouvrez à nouveau le même lien.",
  "This invitation has expired or was already used. Ask your admin for a new link, or sign in if you already set a password.":
    "Cette invitation a expiré ou a déjà été utilisée. Demandez un nouveau lien à votre administrateur, ou connectez-vous si vous avez déjà choisi un mot de passe.",
  "Your session changed or expired. Sign in with your own account, or ask your admin.":
    "Votre session a changé ou a expiré. Connectez-vous avec votre propre compte, ou contactez votre administrateur.",
  "We could not check your access. Try again.": "Nous n'avons pas pu vérifier votre accès. Réessayez.",
  "This invitation no longer gives access. Ask your admin.":
    "Cette invitation ne donne plus accès. Contactez votre administrateur.",
  "instead, or open the invitation they sent you.":
    "à la place, ou ouvrez l'invitation qu'ils vous ont envoyée.",

  /* ── Auth: letting an assistant in ───────────────────────────────────── */
  "It will act as you, inside one company, and only within what this page lists.":
    "Il agira en votre nom, dans une seule entreprise, et uniquement dans les limites indiquées sur cette page.",
  "Which company": "Quelle entreprise",
  "the one whose connection address you gave it":
    "celle dont vous lui avez donné l'adresse de connexion",
  "What it may do": "Ce qu'il peut faire",
  "What it can never do": "Ce qu'il ne peut jamais faire",
  "always on": "toujours actif",
  included: "inclus",
  "Read your leads": "Lire vos leads",
  "Company, contact, stage, value and the outreach history, for one company only.":
    "Entreprise, contact, étape, valeur et historique des contacts, pour une seule entreprise.",
  "Add leads and move them along": "Ajouter des leads et les faire avancer",
  "Create a lead, change a stage, log a call. Everything it writes lands in the lead's history.":
    "Créer un lead, changer une étape, enregistrer un appel. Tout ce qu'il écrit arrive dans l'historique du lead.",
  "Open quotes and contracts": "Ouvrir les devis et contrats",
  "Read the files attached to a lead, because it signs in with your own access to them.":
    "Lire les fichiers joints à un lead, car il se connecte avec vos propres accès.",
  "See who is on your team": "Voir qui fait partie de votre équipe",
  "Names and roles, so it can tell you who owns a lead.":
    "Noms et rôles, pour pouvoir vous dire qui est responsable d'un lead.",
  "Reach a company you were not given access to":
    "Accéder à une entreprise à laquelle vous n'avez pas accès",
  "Delete a lead, a document or a company": "Supprimer un lead, un document ou une entreprise",
  "Invite anyone, change a role, or sign in as you anywhere else":
    "Inviter quelqu'un, changer un rôle, ou se connecter en votre nom ailleurs",
  "Not now": "Pas maintenant",
  "One moment…": "Un instant…",
  "This assistant": "Cet assistant",
  "No redirect returned by the authorization server.":
    "Le serveur d'autorisation n'a renvoyé aucune redirection.",

  /* ── Set-up: account and company ─────────────────────────────────────── */
  "Create your workspace | Sales": "Créez votre espace de travail | Sales",
  "Your company | Sales": "Votre entreprise | Sales",
  "Your team | Sales": "Votre équipe | Sales",
  "How you sell | Sales": "Votre façon de vendre | Sales",
  "Setting up your workspace | Sales": "Préparation de votre espace de travail | Sales",
  "Opening your workspace | Sales": "Ouverture de votre espace de travail | Sales",
  Account: "Compte",
  Team: "Équipe",
  You: "Vous",
  Ready: "Prêt",
  "Set-up": "Configuration",
  "Set-up steps": "Étapes de configuration",
  "Stop losing deals in a spreadsheet.": "Ne perdez plus d'affaires dans un tableur.",
  "No card needed": "Pas de carte requise",
  Free: "Gratuit",
  "Open my workspace": "Ouvrir mon espace de travail",
  "Every lead, every stage, in one list": "Chaque lead, chaque étape, dans une seule liste",
  "Unlimited people, one price for the company":
    "Utilisateurs illimités, un seul prix pour l'entreprise",
  "Quotes and contracts on the lead, not in a mailbox":
    "Devis et contrats sur le lead, pas dans une boîte mail",
  "Create your workspace.": "Créez votre espace de travail.",
  "Create your account": "Créez votre compte",
  "Two minutes. Your first lead is in before the end of it.":
    "Deux minutes. Votre premier lead est là avant la fin.",
  "Setting it up…": "Configuration…",
  "Creating your account…": "Création de votre compte…",
  "Use at least 12 characters for your password.":
    "Utilisez au moins 12 caractères pour votre mot de passe.",
  "At least 12 characters; 15 or more is stronger.":
    "Au moins 12 caractères ; 15 ou plus est plus sûr.",
  "No database is configured for this build.":
    "Aucune base de données n'est configurée pour cette version.",
  "By continuing you agree to the terms and the privacy statement. Your leads are yours: export them whenever you like, and we never sell or share them.":
    "En continuant, vous acceptez les conditions et la déclaration de confidentialité. Vos leads vous appartiennent : exportez-les quand vous voulez. Nous ne les vendons ni ne les partageons jamais.",
  // The same sentence with two inline links arrives in pieces.
  "By continuing you agree to the": "En continuant, vous acceptez les",
  terms: "conditions",
  "and the": "et la",
  "privacy statement": "déclaration de confidentialité",
  "Joining a company that already uses this? Do not start here.":
    "Vous rejoignez une entreprise qui l'utilise déjà ? Ne commencez pas ici.",
  "Joining a company that already uses Sales?":
    "Vous rejoignez une entreprise qui utilise déjà Sales ?",
  "That address already has an account.": "Cette adresse a déjà un compte.",
  "Sign in with it instead.": "Connectez-vous plutôt avec cette adresse.",
  "Sign in with it instead, or open the invitation someone sent you.":
    "Connectez-vous plutôt avec elle, ou ouvrez l'invitation qu'on vous a envoyée.",
  "Confirm your email address first.": "Confirmez d'abord votre adresse e-mail.",
  "We could not sign you in.": "Nous n'avons pas pu vous connecter.",
  "Go to sign in": "Aller à la connexion",
  "Whose leads are these?": "À qui sont ces leads ?",
  "A workspace holds one company. You can add more later and they never mix.":
    "Un espace de travail contient une seule entreprise. Vous pourrez en ajouter d'autres plus tard, sans jamais les mélanger.",
  "A workspace holds one company. Its leads never mix with another's.":
    "Un espace de travail contient une seule entreprise. Ses leads ne se mélangent jamais avec ceux d'une autre.",
  "it goes on quotes, invitations and the website form":
    "il figure sur les devis, les invitations et le formulaire du site",
  "On quotes, invitations and the website form.":
    "Sur les devis, les invitations et le formulaire du site.",
  "Enter your company's name.": "Saisissez le nom de votre entreprise.",
  "Your company": "Votre entreprise",
  "My company": "Mon entreprise",
  "sets your currency and the VAT on your invoice": "définit votre devise et la TVA sur votre facture",
  "Belgium, EUR, 21% VAT": "Belgique, EUR, TVA 21 %",
  "Netherlands, EUR, 21% VAT": "Pays-Bas, EUR, TVA 21 %",
  "France, EUR, 20% VAT": "France, EUR, TVA 20 %",
  "Germany, EUR, 19% VAT": "Allemagne, EUR, TVA 19 %",
  "Luxembourg, EUR, 17% VAT": "Luxembourg, EUR, TVA 17 %",
  "How should we fill it?": "Comment le remplir ?",
  "Where do your first leads come from?": "D'où viennent vos premiers leads ?",
  "Pick one for now. The others are a click away once you are in.":
    "Choisissez-en un pour l'instant. Les autres sont à un clic une fois connecté.",
  "The others are a click away once you are in.": "Les autres sont à un clic une fois connecté.",
  "I have a list already": "J'ai déjà une liste",
  "I have a list": "J'ai une liste",
  "Import a CSV from a trade show, LinkedIn or a spreadsheet.":
    "Importez un CSV d'un salon, de LinkedIn ou d'un tableur.",
  "Put a form on my website": "Placer un formulaire sur mon site",
  "A form on my website": "Un formulaire sur mon site",
  "Every request lands in New, with the page it came from.":
    "Chaque demande arrive dans Nouveau, avec la page d'origine.",
  "anyone who fills it in lands in New, with the campaign attached":
    "chaque personne qui le remplit arrive dans Nouveau, avec la campagne associée",
  "I will add them myself": "Je les ajouterai moi-même",
  "I add them myself": "Je les ajoute moi-même",
  "start empty and type the first one in a minute":
    "commencez à vide et saisissez le premier en une minute",
  "Start empty and type in the first one.": "Commencez à vide et saisissez le premier.",
  "You will land on the import screen": "Vous arriverez sur l'écran d'import",
  "The snippet is waiting in Settings": "Le code vous attend dans Paramètres",
  "You will land on an empty list": "Vous arriverez sur une liste vide",
  "CSV or Excel, up to a few thousand rows at a time.":
    "CSV ou Excel, jusqu'à quelques milliers de lignes à la fois.",
  "Two minutes, and your developer can do it without us.":
    "Deux minutes, et votre développeur peut le faire sans nous.",
  "You can still import or add the form at any point.":
    "Vous pouvez toujours importer ou ajouter le formulaire plus tard.",
  "Drop the file in and we show you its first row, so you can say which column is the company and which is the email. Map it once and we remember it for the next list. Duplicates are matched on email and skipped unless you say otherwise.":
    "Déposez le fichier et nous vous montrons sa première ligne, pour que vous indiquiez quelle colonne contient l'entreprise et laquelle l'e-mail. Associez-le une fois et nous le retenons pour la liste suivante. Les doublons sont repérés par e-mail et ignorés, sauf indication contraire.",
  "You get a snippet to paste on your site, or a hosted page if you would rather not touch the code. Every submission becomes a lead in New, tagged with the page it came from, and whoever is on duty gets an email.":
    "Vous recevez un extrait de code à coller sur votre site, ou une page hébergée si vous préférez ne pas toucher au code. Chaque envoi devient un lead dans Nouveau, avec la page d'origine, et la personne de permanence reçoit un e-mail.",
  "Fair enough. The list starts empty and you add the first company yourself, which takes about thirty seconds. Most people start here and import something later once they trust it.":
    "Très bien. La liste démarre vide et vous ajoutez vous-même la première entreprise, ce qui prend une trentaine de secondes. La plupart des gens commencent ainsi et importent plus tard, une fois en confiance.",
  Continue: "Continuer",
  "Nothing here is permanent. The company name, the country and how leads arrive are all in Settings afterwards.":
    "Rien n'est définitif. Le nom de l'entreprise, le pays et l'arrivée des leads se modifient ensuite dans Paramètres.",
  Skip: "Passer",

  // The company card beside the set-up steps.
  "A list you import": "Une liste importée",
  "Added by hand": "Ajoutés à la main",
  "One workspace, one company": "Un espace de travail, une entreprise",
  "Pick in the next step": "À choisir à l'étape suivante",
  Stages: "Étapes",
  "New · Contacted · Engaged · Meeting · Closing":
    "Nouveau · Contacté · Intéressé · Rendez-vous · Proposition",
  "Sales, sign in": "Sales, connexion",
  "Your leads,": "Vos leads,",
  "in one place.": "au même endroit.",
  "One list for every lead, a board for every stage, and a next step on each, so nothing goes quiet.":
    "Une liste pour chaque lead, un tableau pour chaque étape et une prochaine étape pour chacun, pour que rien ne reste en plan.",
  "One list": "Une seule liste",
  "A next step": "Une prochaine étape",

  /* ── Set-up: team and questions ──────────────────────────────────────── */
  "Who else sells here?": "Qui d'autre vend ici ?",
  "Everyone is included, whatever the workspace costs. People are never charged for here, so the only reason to wait is that you are not sure yet.":
    "Tout le monde est inclus, quel que soit le prix de l'espace de travail. Les personnes ne sont jamais facturées ici : la seule raison d'attendre, c'est que vous n'êtes pas encore sûr.",
  "Add another": "Ajouter une personne",
  "Remove this row": "Supprimer cette ligne",
  "Plenty for now. The rest can come from Settings, in bulk if you like.":
    "C'est suffisant pour l'instant. Le reste peut se faire depuis Paramètres, en masse si vous le souhaitez.",
  "They get an email with a link. Nothing happens to them until they open it.":
    "Ils reçoivent un e-mail avec un lien. Rien ne se passe tant qu'ils ne l'ouvrent pas.",
  "What the three roles can do": "Ce que peuvent faire les trois rôles",
  "Everything, including billing, roles, imports and removing the company.":
    "Tout, y compris la facturation, les rôles, les imports et la suppression de l'entreprise.",
  "The invitations go out once your workspace is open, so they can start straight away.":
    "Les invitations partent dès que votre espace de travail est ouvert, pour qu'ils puissent commencer tout de suite.",
  "Alone is fine. You stay the only person in here until you invite someone from Settings.":
    "Seul, c'est très bien. Vous restez la seule personne ici jusqu'à ce que vous invitiez quelqu'un depuis Paramètres.",
  "Three questions. Nothing to type.": "Trois questions. Rien à saisir.",
  "How do you actually sell?": "Comment vendez-vous concrètement ?",
  "This decides what the app nags you about, and which screen you land on. All of it is changeable later.":
    "Cela détermine ce que l'application vous rappelle et l'écran sur lequel vous arrivez. Tout reste modifiable plus tard.",
  "How many deals are open at once?": "Combien d'affaires sont ouvertes en même temps ?",
  "Under fifty and a list beats a board. Over it, you want the board.":
    "Sous cinquante, une liste vaut mieux qu'un tableau. Au-delà, il vous faut le tableau.",
  "Fewer than 20": "Moins de 20",
  "20 to 50": "20 à 50",
  "50 to 200": "50 à 200",
  "More than 200": "Plus de 200",
  "What usually kills a deal here?": "Qu'est-ce qui fait généralement échouer une affaire chez vous ?",
  "Whatever you pick is what we will nudge you about, and nothing else.":
    "Nous vous relancerons sur ce que vous choisissez, et rien d'autre.",
  "They go quiet on us": "Ils ne donnent plus de nouvelles",
  "We follow up too late": "Nous relançons trop tard",
  "We lose on price": "Nous perdons sur le prix",
  "We never reach the decision maker": "Nous n'atteignons jamais le décideur",
  "It falls off the list entirely": "L'affaire disparaît complètement de la liste",
  "What would make this worth keeping?": "Qu'est-ce qui rendrait cet outil indispensable ?",
  "This decides what sits at the top of your dashboard.":
    "Cela détermine ce qui s'affiche en haut de votre tableau de bord.",
  "Stop forgetting follow-ups": "Ne plus oublier de relances",
  "Know what the pipeline is worth": "Connaître la valeur du pipeline",
  "See which channel brings the good ones": "Voir quel canal amène les bons leads",
  "Hand a deal over without losing the thread": "Transmettre une affaire sans perdre le fil",
  "Get quotes out faster": "Envoyer les devis plus vite",
  "Tap all that apply": "Choisissez toutes les réponses qui conviennent",
  "Tap one": "Choisissez-en une",
  Back: "Retour",
  "Skip this one": "Passer celle-ci",
  "Skip and finish": "Passer et terminer",
  "Nothing tapped yet": "Rien de choisi pour l'instant",
  "Set up my workspace": "Configurer mon espace de travail",
  "Skip the lot if you like. We will pick sensible defaults and you can change them in Settings once you have used it for a week.":
    "Passez tout si vous le souhaitez. Nous choisirons des réglages par défaut raisonnables, modifiables dans Paramètres après une semaine d'utilisation.",

  // The outcome lines under the questions change with the answers.
  "At that volume you will live on the Prospectflow board rather than the list, so we will make that your landing screen.":
    "À ce volume, vous travaillerez plutôt sur le tableau Prospectflow que dans la liste : ce sera donc votre écran d'accueil.",
  "Open pipeline goes to the top of your dashboard, and we will keep asking for a value on leads that do not have one, because an unvalued deal makes that number a lie.":
    "Le pipeline ouvert s'affiche en haut de votre tableau de bord, et nous continuerons à demander une valeur pour les leads qui n'en ont pas, car une affaire sans valeur fausse ce chiffre.",
  "Under fifty open deals, the list is faster than a board, so we will start you on Leads and leave the board a click away.":
    "Sous cinquante affaires ouvertes, la liste est plus rapide qu'un tableau : vous commencerez donc sur Leads, avec le tableau à un clic.",
  "Your dashboard leads with where leads come from, and winning a deal sends its value back to Performance so the ad that started it gets the credit.":
    "Votre tableau de bord commence par l'origine des leads, et une affaire gagnée renvoie sa valeur vers Performance, pour que la publicité qui l'a lancée en reçoive le mérite.",
  'We will put "needs follow-up" at the top and count anything untouched for seven days, which is the one number that moves when you fix this.':
    "Nous plaçons « à relancer » en haut et comptons tout ce qui n'a pas bougé depuis sept jours : c'est le chiffre qui change quand vous corrigez ce point.",

  /* ── Set-up: opening the workspace ───────────────────────────────────── */
  "Building your workspace": "Création de votre espace de travail",
  "Watch this while we set it up.": "Regardez ceci pendant que nous préparons tout.",
  "45 seconds, and you will know how a lead gets from first hello to a signed contract.":
    "45 secondes pour savoir comment un lead passe du premier contact au contrat signé.",
  "No need to wait. The rest keeps running after you click on.":
    "Inutile d'attendre. Le reste continue même si vous passez à la suite.",
  "The film is not in this build yet. Everything else carries on regardless.":
    "La vidéo n'est pas encore dans cette version. Tout le reste continue normalement.",
  "Play the 45 second explainer": "Lire la présentation de 45 secondes",
  "Saving your company": "Enregistrement de votre entreprise",
  "Setting up the stages": "Mise en place des étapes",
  "Preparing your list": "Préparation de votre liste",
  "Put the form on your website": "Placez le formulaire sur votre site",
  "Copy one snippet. Each request lands in New.":
    "Copiez un extrait de code. Chaque demande arrive dans Nouveau.",
  "A CSV or Excel file. Map the columns once.":
    "Un fichier CSV ou Excel. Associez les colonnes une seule fois.",
  "Add your first lead": "Ajoutez votre premier lead",
  "A company, a person and a next step.": "Une entreprise, une personne et une prochaine étape.",
  "One price for the company, however many people.":
    "Un seul prix pour l'entreprise, quel que soit le nombre de personnes.",
  "Give each lead a next step": "Donnez une prochaine étape à chaque lead",
  "A date and an owner, so nothing goes quiet.":
    "Une date et un responsable, pour que rien ne reste en plan.",
  "Three things get the most out of the first week.":
    "Trois choses pour tirer le meilleur de la première semaine.",
  "This takes a few seconds.": "Cela prend quelques secondes.",
  "You were signed out.": "Vous avez été déconnecté.",
  "The workspace did not open.": "L'espace de travail ne s'est pas ouvert.",
  "Sign in again and your set-up carries on.": "Reconnectez-vous et la configuration reprend.",
  "You are not signed in any more, so the workspace was not opened.":
    "Vous n'êtes plus connecté : l'espace de travail n'a donc pas été ouvert.",
  "You are its admin. Everything here can change in Settings.":
    "Vous en êtes l'administrateur. Tout peut être modifié dans Paramètres.",
  First: "En premier",
  "Go to my leads": "Voir mes leads",

  /* ── Shell: navigation, search and errors ────────────────────────────── */
  Sales: "Sales",
  "Verkoop Studio Sales": "Verkoop Studio Sales",
  Dashboard: "Tableau de bord",
  Leads: "Leads",
  Prospectflow: "Prospectflow",
  Documents: "Documents",
  "Quotes and contracts": "Devis et contrats",
  Quotes: "Devis",
  Settings: "Paramètres",
  "Sign out": "Se déconnecter",
  "Switch company": "Changer d'entreprise",
  "Switch to this company": "Passer à cette entreprise",
  Sidebar: "Barre latérale",
  Sections: "Sections",
  Main: "Navigation principale",
  "Expand sidebar": "Déplier la barre latérale",
  "Collapse sidebar": "Replier la barre latérale",
  Workspace: "Espace de travail",
  Companies: "Entreprises",
  Pages: "Pages",
  Search: "Rechercher",
  "Search pages, companies and leads": "Rechercher des pages, entreprises et leads",
  "Searching…": "Recherche…",
  move: "naviguer",
  anywhere: "partout",
  Appearance: "Apparence",
  "Pipeline, inflow and what to do today.": "Pipeline, entrées et tâches du jour.",
  "Every lead, its stage and its owner.": "Chaque lead, son étape et son responsable.",
  "Quotes and contracts.": "Devis et contrats.",
  "Company, team and connections.": "Entreprise, équipe et connexions.",
  "Find and work new prospects.": "Trouvez et travaillez de nouveaux prospects.",
  "Import leads": "Importer des leads",
  "Bring leads in from a spreadsheet.": "Importez des leads depuis un tableur.",
  "All accounts": "Tous les comptes",
  "Sales overview": "Vue d'ensemble commerciale",
  "Page not found": "Page introuvable",
  "The page you're looking for doesn't exist or has been moved.":
    "La page que vous cherchez n'existe pas ou a été déplacée.",
  "Go home": "Retour à l'accueil",
  "Go to home page": "Aller à la page d'accueil",
  "This page didn't load": "Cette page ne s'est pas chargée",
  "Something went wrong on our end. You can try refreshing or head back home.":
    "Un problème est survenu de notre côté. Actualisez la page ou revenez à l'accueil.",
  "Try again": "Réessayer",
  Retry: "Réessayer",
  "Loading…": "Chargement…",
  "Not signed in": "Non connecté",
  "Signed in as": "Connecté en tant que",
  "(you)": "(vous)",
  Cancel: "Annuler",
  Close: "Fermer",
  Save: "Enregistrer",
  "Saving…": "Enregistrement…",
  Open: "Ouvrir",
  Show: "Afficher",
  Clear: "Effacer",
  Done: "Fait",
  Previous: "Précédent",
  Next: "Suivant",
  Today: "Aujourd'hui",
  Yesterday: "Hier",
  Never: "Jamais",
  today: "aujourd'hui",
  yesterday: "hier",
  Later: "Plus tard",

  /* ── Leads: list and board ───────────────────────────────────────────── */
  "Leads | Sales": "Leads | Sales",
  "Every lead, with the three fields the rest of the product reads: value, owner and stage.":
    "Chaque lead, avec les trois champs que le reste du produit utilise : valeur, responsable et étape.",
  View: "Affichage",
  List: "Liste",
  Board: "Tableau",
  "Search leads": "Rechercher des leads",
  "Company, contact or email": "Entreprise, contact ou e-mail",
  "Search company, contact, city, campaign…":
    "Rechercher une entreprise, un contact, une ville, une campagne…",
  "Clear the search": "Effacer la recherche",
  "Clear the filters": "Effacer les filtres",
  "Owner:": "Responsable :",
  "Owner: everyone": "Responsable : tout le monde",
  "Owner: me": "Responsable : moi",
  "Owner: nobody yet": "Responsable : personne pour l'instant",
  "All owners": "Tous les responsables",
  "My leads": "Mes leads",
  "Only my leads": "Seulement mes leads",
  "Everyone's leads": "Les leads de tout le monde",
  "Show everyone's leads": "Afficher les leads de tout le monde",
  "All channels": "Tous les canaux",
  "all channels": "tous les canaux",
  "All stages": "Toutes les étapes",
  "Import a list": "Importer une liste",
  "New lead": "Nouveau lead",
  "Add a lead": "Ajouter un lead",
  "All open and closed": "Tous, ouverts et clôturés",
  "All open": "Tous les ouverts",
  "Everything in the bin": "Tout le contenu de la corbeille",
  "Show everything": "Tout afficher",
  "The bin is empty.": "La corbeille est vide.",
  Company: "Entreprise",
  "Company *": "Entreprise *",
  Contact: "Contact",
  Via: "Via",
  "Came in via": "Arrivé via",
  Stage: "Étape",
  "Pipeline stage": "Étape du pipeline",
  Pipeline: "Pipeline",
  Value: "Valeur",
  "Last touch": "Dernier contact",
  Owner: "Responsable",
  Importance: "Priorité",
  Select: "Sélectionner",
  "Select all": "Tout sélectionner",
  selected: "sélectionné(s)",
  "Move stage": "Changer d'étape",
  "Assign owner": "Attribuer un responsable",
  Export: "Exporter",
  "Export CSV": "Exporter en CSV",
  Nobody: "Personne",
  "Nobody yet": "Personne pour l'instant",
  Unassigned: "Non attribué",
  "Not valued": "Sans valeur",
  "Log a call": "Enregistrer un appel",
  "Open the lead": "Ouvrir le lead",
  "Loading leads…": "Chargement des leads…",
  "Could not load leads.": "Impossible de charger les leads.",
  "Nothing matches these filters.": "Rien ne correspond à ces filtres.",
  "No leads match these filters.": "Aucun lead ne correspond à ces filtres.",
  "Your move: no leads yet. Import a list or add the first one.":
    "À vous de jouer : pas encore de leads. Importez une liste ou ajoutez le premier.",
  "Back to the live leads": "Retour aux leads actifs",
  "A lead with no estimated value is not counted in the open pipeline figure on the dashboard. Value, owner and stage are the three fields the rest of the product reads, so they sit in the table rather than one level down.":
    "Un lead sans valeur estimée n'est pas compté dans le pipeline ouvert du tableau de bord. Valeur, responsable et étape sont les trois champs que le reste du produit utilise : ils figurent donc dans le tableau et non un niveau plus bas.",
  "Sign in again to move this lead.": "Reconnectez-vous pour déplacer ce lead.",
  "Could not refresh just now, so this is the last data that loaded.":
    "Actualisation impossible pour le moment : voici les dernières données chargées.",
  "counting…": "calcul…",

  // Stages, with what each one means and what to do next.
  New: "Nouveau",
  Contacted: "Contacté",
  Engaged: "Intéressé",
  "Meeting booked": "Rendez-vous fixé",
  Meeting: "Rendez-vous",
  Closing: "Proposition",
  Closed: "Clôturé",
  Won: "Gagné",
  Lost: "Perdu",
  "In the list, nobody reached out yet.": "Dans la liste, personne ne l'a encore contacté.",
  "First outreach is out, no reply yet.": "Premier contact envoyé, pas encore de réponse.",
  "They replied or showed interest.": "Ils ont répondu ou montré de l'intérêt.",
  "A call or visit is agreed.": "Un appel ou une visite est convenu.",
  "Everything is on the table, waiting for the final yes.":
    "Tout est sur la table, en attente du oui définitif.",
  "Deal closed, they are a client.": "Affaire conclue, c'est un client.",
  "No deal for now.": "Pas d'affaire pour l'instant.",
  "Send the first email, LinkedIn message or make the first call.":
    "Envoyez le premier e-mail ou message LinkedIn, ou passez le premier appel.",
  "Qualify the need and propose a date for a meeting.":
    "Qualifiez le besoin et proposez une date de rendez-vous.",
  "Prepare the meeting, then agree the details after it.":
    "Préparez le rendez-vous, puis fixez les détails ensuite.",
  "Chase the decision maker and confirm the booking date.":
    "Relancez le décideur et confirmez la date de réservation.",
  "Note the reason and set a date to try again later.":
    "Notez la raison et fixez une date pour réessayer plus tard.",
  "Change step?": "Changer d'étape ?",
  "Yes, change step": "Oui, changer d'étape",

  // Channels, kinds of contact and priority.
  Channel: "Canal",
  Source: "Source",
  Campaign: "Campagne",
  "Campaign / list": "Campagne / liste",
  Email: "E-mail",
  Call: "Appel",
  Note: "Note",
  LinkedIn: "LinkedIn",
  "Ads / inbound": "Publicités / demandes",
  "Ads or inbound": "Publicité ou demande entrante",
  Referral: "Recommandation",
  "Website request": "Demande via le site",
  "CSV import": "Import CSV",
  "Key account": "Compte clé",
  High: "Haute",
  Medium: "Moyenne",
  Low: "Basse",
  Cold: "Très basse",

  // Grouping by date to follow up.
  Overdue: "En retard",
  "Due today": "Prévu aujourd'hui",
  "Next 7 days": "7 prochains jours",
  "No date set": "Aucune date définie",
  "This week": "Cette semaine",
  "No date": "Sans date",
  "No date planned yet": "Pas encore de date prévue",
  "past the agreed date": "date convenue dépassée",
  "planned for today": "prévu aujourd'hui",
  "coming up": "à venir",
  "Due in the next 7 days.": "Prévu dans les 7 prochains jours.",
  "Past the agreed date — do these first.": "Date convenue dépassée : à traiter en premier.",
  "Planned for today.": "Prévu aujourd'hui.",
  "Planned further out.": "Prévu plus tard.",
  "Nothing in this group.": "Rien dans ce groupe.",
  "To contact": "À contacter",
  "View only": "Lecture seule",
  "Not worked yet": "Pas encore traité",

  // Adding a lead.
  "Log a company from any channel. You become the owner.":
    "Enregistrez une entreprise venant de n'importe quel canal. Vous en devenez le responsable.",
  "A company from any channel. You become the owner.":
    "Une entreprise venant de n'importe quel canal. Vous en devenez le responsable.",
  "Contact name": "Nom du contact",
  "Job title": "Fonction",
  Phone: "Téléphone",
  Website: "Site web",
  City: "Ville",
  Country: "Pays",
  "LinkedIn URL": "URL LinkedIn",
  Notes: "Notes",
  "Where it lands": "Où il arrive",
  "Save lead": "Enregistrer le lead",
  "Edit lead": "Modifier le lead",
  "Lead added": "Lead ajouté",
  "Lead updated": "Lead mis à jour",
  "Lead details": "Détails du lead",
  "Add as lead": "Ajouter comme lead",

  // The Prospectflow board.
  "Prospect flow": "Prospectflow",
  "See them as a list": "Voir en liste",
  "Loading prospects…": "Chargement des prospects…",
  "Loading failed.": "Échec du chargement.",
  "all valued": "tous valorisés",
  "No contact yet": "Pas encore de contact",
  "Nothing here. Drop a card in, or move one along from the left.":
    "Rien ici. Déposez une carte, ou faites-en avancer une depuis la gauche.",
  "Won and lost sit outside the flow": "Les gagnés et perdus sont hors du flux",
  "a finished deal is an outcome, not a column you drag through":
    "une affaire terminée est un résultat, pas une colonne à traverser",
  "Move failed. Please try again.": "Le déplacement a échoué. Réessayez.",

  /* ── Lead sheet ──────────────────────────────────────────────────────── */
  Lead: "Lead",
  Activity: "Activité",
  Details: "Détails",
  Files: "Fichiers",
  History: "Historique",
  "No owner": "Aucun responsable",
  "Deal value": "Valeur de l'affaire",
  "your estimate": "votre estimation",
  "nobody has put a number on this yet": "personne n'a encore donné de montant",
  "an estimate, owner unknown": "une estimation, responsable inconnu",
  "Leave it empty to unset it.": "Laissez vide pour effacer la valeur.",
  "Enter a non-negative amount with up to 2 decimals, without thousands separators.":
    "Saisissez un montant positif ou nul, avec 2 décimales au maximum, sans séparateur de milliers.",
  "Move this lead to another stage": "Passer ce lead à une autre étape",
  "Mark won": "Marquer comme gagné",
  "Mark lost": "Marquer comme perdu",
  "Marked won": "Gagné",
  "Marked lost": "Perdu",
  "Log what just happened": "Enregistrez ce qui vient de se passer",
  "Kind of contact": "Type de contact",
  "What happened": "Ce qui s'est passé",
  "Log it": "Enregistrer",
  "Logging…": "Enregistrement…",
  Logged: "Enregistré",
  "Log outreach": "Enregistrer un contact",
  "Outreach logged": "Contact enregistré",
  "Plan & log": "Planifier et enregistrer",
  "What did you send or discuss?": "Qu'avez-vous envoyé ou discuté ?",
  "Logging a contact sets the last touch to today, which is what takes this lead off the follow-up list.":
    "Enregistrer un contact fixe le dernier contact à aujourd'hui, ce qui retire ce lead de la liste des relances.",
  "What did they actually say?": "Qu'ont-ils dit exactement ?",
  "What did you send them?": "Que leur avez-vous envoyé ?",
  "Connected, or sent a note about what?": "Connectés, ou un message envoyé à quel sujet ?",
  "When is it, where, and who is coming?": "Quand, où, et qui vient ?",
  "What did they come back to the site for?": "Pourquoi sont-ils revenus sur le site ?",
  "Something worth remembering next time.": "Quelque chose à retenir pour la prochaine fois.",
  "Activity saved, but the last-contact date could not be updated.":
    "Activité enregistrée, mais la date du dernier contact n'a pas pu être mise à jour.",
  "Who they are": "Qui ils sont",
  "Anything else worth knowing": "Autre chose à savoir",
  "What came in with them, what they asked for, what to watch out for.":
    "Ce qui est arrivé avec eux, ce qu'ils ont demandé, ce à quoi faire attention.",
  "General notes about this account...": "Notes générales sur ce compte...",
  "Add a comment for this step...": "Ajoutez un commentaire pour cette étape...",
  "Comment saved": "Commentaire enregistré",
  "Save comment": "Enregistrer le commentaire",
  "No comment on this step yet.": "Pas encore de commentaire pour cette étape.",
  "No outreach logged for this lead yet.": "Aucun contact enregistré pour ce lead.",
  "Open LinkedIn profile": "Ouvrir le profil LinkedIn",
  Quote: "Devis",
  Contract: "Contrat",
  "What kind of document": "Type de document",
  "Upload a file": "Charger un fichier",
  "Uploading…": "Envoi…",
  "PDF or Word. It shows up on the Quotes and contracts page too.":
    "PDF ou Word. Il apparaît aussi sur la page Devis et contrats.",
  "Document uploaded": "Document chargé",
  "Upload failed. PDF, Word or an image, up to 20 MB.":
    "Échec du chargement. PDF, Word ou une image, jusqu'à 20 Mo.",
  "Allow pop-ups to open the document.": "Autorisez les fenêtres pop-up pour ouvrir le document.",
  "Could not open document.": "Impossible d'ouvrir le document.",
  "Everything that happened": "Tout ce qui s'est passé",
  "nothing logged yet": "rien d'enregistré pour l'instant",
  "Your move. Log the first call, email or note above and it starts here.":
    "À vous de jouer. Enregistrez ci-dessus le premier appel, e-mail ou note, et l'historique commence ici.",
  "Nothing here is deleted. A lead you drop goes to the bin and can come back with its whole history.":
    "Rien n'est supprimé ici. Un lead que vous abandonnez va dans la corbeille et peut revenir avec tout son historique.",
  "Move to the bin": "Mettre à la corbeille",
  "Take it out of the bin": "Sortir de la corbeille",
  "Restore from the bin": "Restaurer depuis la corbeille",
  "Lead restored": "Lead restauré",
  "Moved to the bin": "Mis à la corbeille",
  // "Show the other {n}" arrives as two text nodes.
  "Show the other": "Afficher les autres :",

  /* ── Dashboard ───────────────────────────────────────────────────────── */
  "Dashboard | Sales": "Tableau de bord | Sales",
  "Sales dashboard": "Tableau de bord commercial",
  "Sales command centre": "Vue d'ensemble commerciale",
  "Which leads": "Quels leads",
  Everyone: "Tout le monde",
  Mine: "Les miens",
  "just now": "à l'instant",
  Refresh: "Actualiser",
  "Refreshed just now": "Actualisé à l'instant",
  "Refreshing…": "Actualisation…",
  "Manage leads": "Gérer les leads",
  "New this week": "Nouveaux cette semaine",
  "Open pipeline": "Pipeline ouvert",
  "Open pipeline (estimated)": "Pipeline ouvert (estimé)",
  "Win rate": "Taux de réussite",
  "Needs follow-up": "À relancer",
  "quiet for 7 days or more": "sans nouvelles depuis 7 jours ou plus",
  "7+ days without contact": "7 jours ou plus sans contact",
  "Leads in": "Leads entrants",
  "New leads per week": "Nouveaux leads par semaine",
  "last 8 weeks": "8 dernières semaines",
  "Pipeline by stage": "Pipeline par étape",
  "Add an estimated value to open leads to see where the money sits.":
    "Ajoutez une valeur estimée aux leads ouverts pour voir où se trouve l'argent.",
  "Where are your prospects?": "Où en sont vos prospects ?",
  "Won and lost are not counted here.": "Les gagnés et perdus ne sont pas comptés ici.",
  "Next step": "Prochaine étape",
  "Keep things moving.": "Faites avancer les choses.",
  "Suggested from last contact, stage and value. None of it happens on its own: it is what you could do today.":
    "Suggéré d'après le dernier contact, l'étape et la valeur. Rien ne se fait tout seul : c'est ce que vous pourriez faire aujourd'hui.",
  "Make first contact": "Établir le premier contact",
  "5+ days in New, nobody reached out": "5 jours ou plus dans Nouveau, personne n'a pris contact",
  "Add an estimated value": "Ajouter une valeur estimée",
  "open prospects with no amount": "prospects ouverts sans montant",
  "Follow up on the proposal": "Relancer la proposition",
  "in Closing, quiet for a week": "en Proposition, sans nouvelles depuis une semaine",
  "Loading dashboard…": "Chargement du tableau de bord…",
  "Could not load data.": "Impossible de charger les données.",
  "Back to the dashboard": "Retour au tableau de bord",
  "Last 7 days": "7 derniers jours",
  "Last 30 days": "30 derniers jours",
  "Last 90 days": "90 derniers jours",
  "This year": "Cette année",
  "Reporting period": "Période",
  "New leads in period": "Nouveaux leads sur la période",
  "Total leads": "Total des leads",
  "still open": "encore ouverts",
  "Open accounts": "Comptes ouverts",
  "open account": "compte ouvert",
  "open accounts": "comptes ouverts",
  "Open leads": "Leads ouverts",
  "Pipeline stages": "Étapes du pipeline",
  "Leads per channel": "Leads par canal",
  "Key accounts to protect": "Comptes clés à préserver",
  "Latest logged outreach": "Derniers contacts enregistrés",
  "Every channel — email, LinkedIn, ads and referrals — in one place.":
    "Tous les canaux (e-mail, LinkedIn, publicités et recommandations) au même endroit.",
  "No leads yet — add one or import a CSV to get started.":
    "Pas encore de leads. Ajoutez-en un ou importez un CSV pour commencer.",
  "No new leads in this period — widen the reporting period above.":
    "Aucun nouveau lead sur cette période. Élargissez la période ci-dessus.",
  "Nothing logged yet.": "Rien d'enregistré pour l'instant.",

  // The first-run state, before anything is in.
  "Workspace is live": "L'espace de travail est prêt",
  "Empty, which is exactly how it should look right now.":
    "Vide, et c'est exactement normal pour l'instant.",
  "Three things turn this into something you open every morning. The first one takes thirty seconds.":
    "Trois choses en font un outil que vous ouvrirez chaque matin. La première prend trente secondes.",
  "Workspace created": "Espace de travail créé",
  "Import your list": "Importez votre liste",
  "a CSV from a trade show, LinkedIn or your old spreadsheet":
    "un CSV d'un salon, de LinkedIn ou de votre ancien tableur",
  "the list you said you had when you signed up":
    "la liste que vous avez mentionnée à l'inscription",
  "Invite your team": "Invitez votre équipe",
  "everyone is included in the price, so this costs nothing":
    "tout le monde est inclus dans le prix, cela ne coûte donc rien",
  "Put the form on your site": "Placez le formulaire sur votre site",
  "leads that arrive while you sleep": "des leads qui arrivent pendant que vous dormez",
  Import: "Importer",
  Invite: "Inviter",
  "Get it": "Le récupérer",
  "Nothing has come in yet. Add one and this starts counting.":
    "Rien n'est encore arrivé. Ajoutez-en un et le compteur démarre.",
  "Needs leads with a value on them. The value is yours to estimate, not ours.":
    "Il faut des leads avec une valeur. C'est à vous de l'estimer, pas à nous.",
  "Only means something once you have won or lost a few. Weeks away, not minutes.":
    "N'a de sens qu'après quelques affaires gagnées ou perdues. Une question de semaines, pas de minutes.",
  "Nobody is waiting on you. That is the good kind of empty.":
    "Personne ne vous attend. C'est le bon type de vide.",
  "Nothing to do": "Rien à faire",
  "Your leads": "Vos leads",
  "none yet": "aucun pour l'instant",
  "Three ways to fill this, in order of effort.":
    "Trois façons de remplir ceci, de la plus simple à la plus exigeante.",
  "Typing one in is the fastest way to see how it works. Importing is the fastest way to get your real work in here. The form is the one that keeps working after you close the laptop.":
    "En saisir un vous-même est le moyen le plus rapide de voir comment ça marche. L'import est le moyen le plus rapide d'y mettre votre vrai travail. Le formulaire continue de travailler une fois l'ordinateur fermé.",
  "CSV or Excel, map it once": "CSV ou Excel, à associer une fois",
  "Add one by hand": "En ajouter un à la main",
  "about thirty seconds": "environ trente secondes",
  "Put a form on your site": "Placez un formulaire sur votre site",
  "and they arrive on their own": "et ils arrivent tout seuls",
  "Every empty panel here says which of the three it is: your move, a matter of time, or nothing to do. A screen that says “no data” four times teaches nobody anything.":
    "Chaque panneau vide indique de quel cas il s'agit : à vous de jouer, une question de temps, ou rien à faire. Un écran qui affiche quatre fois « aucune donnée » n'apprend rien à personne.",

  /* ── Import ──────────────────────────────────────────────────────────── */
  "Import a list | Sales": "Importer une liste | Sales",
  "CSV import | Sales CRM": "Import CSV | Sales CRM",
  "Lead CSV import": "Import CSV de leads",
  "Map a CSV once — company, contact, email — and we remember the mapping for the next list.":
    "Associez un CSV une seule fois (entreprise, contact, e-mail) et nous retenons l'association pour la liste suivante.",
  "A CSV or Excel file. Map the columns once and we remember them.":
    "Un fichier CSV ou Excel. Associez les colonnes une fois et nous les retenons.",
  "A CSV from a trade show, LinkedIn or a scraper. Map it once and we remember the mapping for next time.":
    "Un CSV d'un salon, de LinkedIn ou d'un outil d'extraction. Associez-le une fois et nous retenons l'association pour la prochaine fois.",
  "Back to leads": "Retour aux leads",
  "New import": "Nouvel import",
  "Import steps": "Étapes de l'import",
  "Match the columns": "Associer les colonnes",
  "No file chosen yet": "Aucun fichier choisi",
  "A CSV export, up to a few thousand rows at a time.":
    "Un export CSV, jusqu'à quelques milliers de lignes à la fois.",
  "Choose a file": "Choisir un fichier",
  "Choose another file": "Choisir un autre fichier",
  "CSV file": "Fichier CSV",
  "Upload the file": "Charger le fichier",
  "Upload the file here": "Chargez le fichier ici",
  "How to upload your contacts": "Comment importer vos contacts",
  "This file has no data rows.": "Ce fichier ne contient aucune ligne de données.",
  "That file has no data rows.": "Ce fichier ne contient aucune ligne de données.",
  "Nothing to import.": "Rien à importer.",
  "Map columns": "Associer les colonnes",
  "Not mapped": "Non associé",
  Required: "Obligatoire",
  "Which column is what": "Quelle colonne contient quoi",
  "Column in your file": "Colonne de votre fichier",
  "First row says": "Première ligne",
  "Goes into": "Va dans",
  "Leave it out": "Ignorer",
  needed: "requis",
  // "{n} of {total} columns mapped" and "What {column} becomes" arrive in pieces.
  "columns mapped": "colonnes associées",
  What: "Ce que",
  becomes: "devient",
  "What happens to them": "Ce qu'il advient d'eux",
  "Who owns them": "Qui en est responsable",
  "one person, or split evenly across the team":
    "une personne, ou réparti équitablement dans l'équipe",
  "Split across the team": "Répartir dans l'équipe",
  "Where they land": "Où ils arrivent",
  "every imported lead starts in the same stage": "chaque lead importé commence à la même étape",
  "Call the list something": "Donnez un nom à la liste",
  "it becomes their campaign, so you can filter on it later":
    "il devient leur campagne, pour pouvoir filtrer dessus plus tard",
  "Trade show list": "Liste du salon",
  "Campaign / list name": "Nom de la campagne / liste",
  "Channel these leads came from": "Canal d'origine de ces leads",
  "Skip the ones you already have": "Ignorer ceux que vous avez déjà",
  "matched on email first, then on LinkedIn, then on company and contact":
    "comparaison d'abord sur l'e-mail, puis sur LinkedIn, puis sur l'entreprise et le contact",
  "Matched on email, then LinkedIn URL, then company + contact name.":
    "Comparaison sur l'e-mail, puis l'URL LinkedIn, puis l'entreprise + le nom du contact.",
  "What to do with duplicates": "Que faire des doublons",
  "Skip duplicates": "Ignorer les doublons",
  "Update existing": "Mettre à jour les existants",
  "Update existing leads with new info": "Mettre à jour les leads existants avec les nouvelles infos",
  "We skip what we already know": "Nous ignorons ce que nous connaissons déjà",
  "Before you press it": "Avant de cliquer",
  "new leads": "nouveaux leads",
  "Rows in the file": "Lignes dans le fichier",
  "Already in your leads": "Déjà dans vos leads",
  "Missing a company name": "Sans nom d'entreprise",
  "Importing…": "Import…",
  "Say which column is the company first.": "Indiquez d'abord quelle colonne contient l'entreprise.",
  "Nothing new to import.": "Rien de nouveau à importer.",
  "Could not start the import": "Impossible de lancer l'import",
  "Nothing is overwritten. An import you regret can be undone from the import history for":
    "Rien n'est écrasé. Un import regretté peut être annulé depuis l'historique des imports pendant",
  "days.": "jours.",
  "What you imported before": "Vos imports précédents",
  "Recent imports": "Imports récents",
  "No imports yet.": "Pas encore d'imports.",
  "Nothing imported yet. Lists you import show here, with an undo for 30 days.":
    "Rien d'importé pour l'instant. Les listes importées apparaissent ici, annulables pendant 30 jours.",
  imported: "importés",
  "Undo this import": "Annuler cet import",
  "Undoing…": "Annulation…",
  "Move every lead this import created to the bin":
    "Mettre à la corbeille tous les leads créés par cet import",
  "Import new ones as leads": "Importer les nouveaux comme leads",
  "Hub leads that are brand new": "Leads entièrement nouveaux",
  "Search company, contact, tag or account manager":
    "Rechercher une entreprise, un contact, un tag ou un gestionnaire de compte",
  "Account manager": "Gestionnaire de compte",
  Tags: "Tags",
  "All contacts": "Tous les contacts",
  "Also a hub lead": "Aussi un lead dans l'espace",
  "In the hub": "Dans l'espace",
  Click: "Cliquez",
  Synced: "Synchronisé",
  "Why this list matters": "Pourquoi cette liste compte",

  /* ── Documents ───────────────────────────────────────────────────────── */
  "Quotes and contracts | Sales": "Devis et contrats | Sales",
  "Search company or document": "Rechercher une entreprise ou un document",
  "Document type": "Type de document",
  All: "Tout",
  Everything: "Tout",
  Contracts: "Contrats",
  "Company A to Z": "Entreprise de A à Z",
  "Company Z to A": "Entreprise de Z à A",
  "Upload to a lead": "Charger sur un lead",
  "Companies with paperwork": "Entreprises avec documents",
  "sent, across every stage": "envoyés, toutes étapes confondues",
  "signed and unsigned": "signés et non signés",
  "Everything, by company": "Tout, par entreprise",
  "Loading documents…": "Chargement des documents…",
  "The document library could not be loaded in full.":
    "La bibliothèque de documents n'a pas pu être chargée entièrement.",
  "Nothing matches that search.": "Rien ne correspond à cette recherche.",
  "Your move: nothing is filed yet. Open a lead and upload its quote, and it appears here.":
    "À vous de jouer : rien n'est encore classé. Ouvrez un lead, chargez son devis, et il apparaît ici.",
  "No quotes filed yet.": "Aucun devis classé pour l'instant.",
  "No contracts filed yet.": "Aucun contrat classé pour l'instant.",
  // "No {quotes|contracts} filed yet." arrives as three text nodes.
  No: "Pas encore de",
  quotes: "devis",
  contracts: "contrats",
  "filed yet.": "classés.",
  "No leads in this workspace yet, so there is nothing to file against.":
    "Pas encore de leads dans cet espace de travail, donc rien auquel rattacher un document.",
  "A document belongs to a lead, not to this page. Upload it on the lead and it appears here; there is no second filing system to keep in step.":
    "Un document appartient à un lead, pas à cette page. Chargez-le sur le lead et il apparaît ici ; pas de second classement à tenir à jour.",
  "Open documents": "Ouvrir les documents",

  /* ── Settings ────────────────────────────────────────────────────────── */
  "Settings | Sales": "Paramètres | Sales",
  "Your account, your company, your team and what connects to it.":
    "Votre compte, votre entreprise, votre équipe et ce qui s'y connecte.",
  "Settings and team": "Paramètres et équipe",
  "Settings & team": "Paramètres et équipe",
  General: "Général",
  Integrations: "Intégrations",
  "this company": "cette entreprise",
  "Lead sources": "Sources de leads",
  "Company name": "Nom de l'entreprise",
  "shown on quotes, invites and the website form":
    "affiché sur les devis, les invitations et le formulaire du site",
  "Company name saved": "Nom de l'entreprise enregistré",
  Language: "Langue",
  "yours only, it does not change what your team sees":
    "pour vous seul, sans effet sur ce que voit votre équipe",
  "Light or dark, on this device.": "Clair ou sombre, sur cet appareil.",
  "Password changed": "Mot de passe modifié",
  "At least 12 characters. 15 or more is stronger.":
    "Au moins 12 caractères. 15 ou plus est plus sûr.",
  Change: "Modifier",
  "Temporary password": "Mot de passe temporaire",
  "Other devices": "Autres appareils",
  "Sign out everywhere except here.": "Se déconnecter partout sauf ici.",
  "Sign out other devices": "Déconnecter les autres appareils",
  "Signed out on every other device": "Déconnecté de tous les autres appareils",
  "On this device. Your data stays as it is.": "Sur cet appareil. Vos données restent intactes.",
  "Slide to sign out": "Glissez pour vous déconnecter",
  "Signing out": "Déconnexion",

  // Plan.
  Plan: "Formule",
  "Free, for the whole company": "Gratuit, pour toute l'entreprise",
  "counting your leads…": "comptage de vos leads…",
  "Everyone in the company is included, however many people you invite. Nothing locks, goes read-only or stops working when the count moves.":
    "Tout le monde dans l'entreprise est inclus, quel que soit le nombre de personnes invitées. Rien ne se bloque, ne passe en lecture seule ou ne cesse de fonctionner quand le nombre change.",

  // Website form and reporting.
  "Website request form": "Formulaire de demande du site",
  "a form on your site that drops straight into New":
    "un formulaire sur votre site qui arrive directement dans Nouveau",
  "Website requests": "Demandes via le site",
  "B2B requests from the website": "Demandes B2B depuis le site",
  "Receiving address": "Adresse de réception",
  "Copy the snippet": "Copier le code",
  "Snippet copied": "Code copié",
  "Copy example": "Copier l'exemple",
  "Show the token": "Afficher le jeton",
  "Hide the token": "Masquer le jeton",
  "No token yet": "Pas encore de jeton",
  "Copy token": "Copier le jeton",
  "Rotate it": "Le renouveler",
  "Rotating…": "Renouvellement…",
  "New token created": "Nouveau jeton créé",
  "The token goes in the snippet’s header. Rotating it stops the old one working, so replace the snippet on your site at the same time.":
    "Le jeton se place dans l'en-tête du code. Le renouveler désactive l'ancien : remplacez donc le code sur votre site en même temps.",
  "won deal values go back to the ad reports, so a lead becomes revenue there":
    "la valeur des affaires gagnées remonte dans les rapports publicitaires, où un lead devient du chiffre d'affaires",
  "Paste these two into": "Collez ces deux éléments dans",
  ". The address is the feed it reads; the token is what proves it is yours.":
    ". L'adresse est le flux qu'il lit ; le jeton prouve qu'il vous appartient.",
  Connected: "Connecté",
  "Not connected": "Non connecté",
  Manage: "Gérer",
  "New reporting token created": "Nouveau jeton de reporting créé",
  "Copy address": "Copier l'adresse",
  "Address copied": "Adresse copiée",
  "Show me where they came from": "Montrez-moi d'où ils viennent",
  "They came from an ad or your site in the last 30 days. This app cannot tell you which ad, post or search brought them. Verkoop Studio Performance can.":
    "Ils sont venus d'une publicité ou de votre site au cours des 30 derniers jours. Cette application ne peut pas vous dire quelle publicité, quelle publication ou quelle recherche les a amenés. Verkoop Studio Performance le peut.",

  // People and roles.
  People: "Personnes",
  Role: "Rôle",
  "Role for": "Rôle de",
  Admin: "Administrateur",
  "Team leader": "Chef d'équipe",
  "Sales rep": "Commercial",
  "Leader view": "Vue chef d'équipe",
  Both: "Les deux",
  "Team member": "Membre de l'équipe",
  "Team (optional)": "Équipe (facultatif)",
  "Team & ownership": "Équipe et responsables",
  "Everything, including roles, imports, the website form and removing the company.":
    "Tout, y compris les rôles, les imports, le formulaire du site et la suppression de l'entreprise.",
  "Sees and edits the whole team's leads, assigns owners, imports lists.":
    "Voit et modifie les leads de toute l'équipe, attribue les responsables, importe des listes.",
  "Works their own leads, and can read the rest without changing them.":
    "Travaille ses propres leads et peut consulter les autres sans les modifier.",
  "A role is not a wall between people. Everyone sees the same pipeline; the role decides who can change a stage on someone else’s lead, invite people, and import a list.":
    "Un rôle n'est pas un mur entre les personnes. Tout le monde voit le même pipeline ; le rôle détermine qui peut changer l'étape du lead d'un autre, inviter des personnes et importer une liste.",
  "Role updated": "Rôle mis à jour",
  "Nobody in this role yet.": "Personne avec ce rôle pour l'instant.",
  "You cannot remove yourself": "Vous ne pouvez pas vous retirer vous-même",
  Remove: "Retirer",
  "Remove this person?": "Retirer cette personne ?",
  "Remove them": "La retirer",
  "Removing…": "Retrait…",
  "Member removed from this company": "Membre retiré de cette entreprise",

  // Account requests.
  "New account requests": "Nouvelles demandes de compte",
  "Review them": "Les examiner",
  "Give them an account": "Leur donner un compte",
  "Name not given": "Nom non indiqué",
  "Name not provided": "Nom non renseigné",
  Approve: "Approuver",
  Decline: "Refuser",
  "Decline them all": "Tout refuser",
  "Declining…": "Refus…",
  "Account approved": "Compte approuvé",
  "Account declined": "Compte refusé",
  "Request declined": "Demande refusée",
  "All requests declined": "Toutes les demandes refusées",

  // Invitations.
  "Invite someone": "Inviter quelqu'un",
  "Invite a team member": "Inviter un membre de l'équipe",
  "they get an email, or you copy the link and send it yourself":
    "la personne reçoit un e-mail, ou vous copiez le lien et l'envoyez vous-même",
  "Their name": "Son nom",
  "Email address": "Adresse e-mail",
  "name@yourcompany.be": "nom@votreentreprise.be",
  "Their role": "Son rôle",
  "Send the invite": "Envoyer l'invitation",
  "Sending…": "Envoi…",
  "Invitation sent by email": "Invitation envoyée par e-mail",
  "Email sending could not be confirmed. Copy the link below instead.":
    "L'envoi de l'e-mail n'a pas pu être confirmé. Copiez plutôt le lien ci-dessous.",
  "You can also copy the link and send it yourself — only to them.":
    "Vous pouvez aussi copier le lien et l'envoyer vous-même, uniquement à cette personne.",
  "Invitation link": "Lien d'invitation",
  "Copy the link": "Copier le lien",
  "Link copied": "Lien copié",
  "Select and copy the link above.": "Sélectionnez et copiez le lien ci-dessus.",
  "nothing happens to them until they open the link":
    "rien ne se passe tant que la personne n'ouvre pas le lien",
  "Take it back": "Annuler l'invitation",
  "Invitation taken back": "Invitation annulée",
  "expired, invite them again": "expirée, invitez à nouveau",
  "Create account": "Créer le compte",
  "Creating…": "Création…",
  "Team member added": "Membre ajouté",
  "As admin you can create an account for anyone here and set their role right away. Share the temporary password with them — colleagues can also sign themselves up on the login page, and they start as Sales rep until you change their role above.":
    "En tant qu'administrateur, vous pouvez créer ici un compte pour n'importe qui et définir son rôle immédiatement. Communiquez-lui le mot de passe temporaire. Vos collègues peuvent aussi s'inscrire eux-mêmes sur la page de connexion : ils commencent comme commercial jusqu'à ce que vous changiez leur rôle ci-dessus.",

  // Ownership of accounts.
  "Move accounts to another owner": "Transférer des comptes à un autre responsable",
  From: "De",
  To: "À",
  "Pick a rep": "Choisissez un commercial",
  Accounts: "Comptes",
  Live: "Actifs",
  Touches: "Contacts",
  "Their pipeline": "Leur pipeline",
  "Everything has an owner. Nice.": "Tout a un responsable.",
  "Unassigned accounts": "Comptes non attribués",

  // Assistants (ChatGPT, Claude and others).
  Assistants: "Assistants",
  "ChatGPT, Claude and other clients": "ChatGPT, Claude et d'autres clients",
  "they can read and update leads for you, under your own permissions":
    "ils peuvent lire et mettre à jour les leads pour vous, avec vos propres droits",
  "Connect another": "En connecter un autre",
  "What they are allowed to do": "Ce qu'ils peuvent faire",
  "an assistant never gets more than the person who connected it":
    "un assistant n'obtient jamais plus que la personne qui l'a connecté",
  "Read leads": "Lire les leads",
  "Add and update leads": "Ajouter et mettre à jour des leads",
  "Log what happened": "Enregistrer ce qui s'est passé",
  "Connect ChatGPT": "Connecter ChatGPT",
  "Connect ChatGPT | Sales CRM": "Connecter ChatGPT | Sales CRM",
  "Your connection URL": "Votre URL de connexion",
  "Copy URL": "Copier l'URL",
  "Set it up in ChatGPT": "Le configurer dans ChatGPT",
  "Or paste this in a manual config file": "Ou collez ceci dans un fichier de configuration manuel",
  "Copy config": "Copier la configuration",
  "What ChatGPT can do for you": "Ce que ChatGPT peut faire pour vous",
  "Everything ChatGPT adds shows up instantly on Leads and the dashboard, with your name on the touch.":
    "Tout ce que ChatGPT ajoute apparaît aussitôt dans Leads et sur le tableau de bord, avec votre nom sur le contact.",
  "Every rep gets their own connection. ChatGPT signs in as you, so anything it adds lands on your accounts and respects the same permissions as the app — nobody sees more than they should.":
    "Chaque commercial a sa propre connexion. ChatGPT se connecte en votre nom : tout ce qu'il ajoute arrive sur vos comptes et respecte les mêmes droits que l'application. Personne ne voit plus que ce qu'il doit voir.",
  "Add a new B2B account from email, LinkedIn, ads or cold calling.":
    "Ajoutez un nouveau compte B2B issu de l'e-mail, de LinkedIn, des publicités ou de la prospection téléphonique.",
  "Look up accounts before adding anything, so no duplicates.":
    "Recherchez les comptes avant d'ajouter quoi que ce soit, pour éviter les doublons.",
  "Log an email, LinkedIn message, ad reply, call, meeting or note.":
    "Enregistrez un e-mail, un message LinkedIn, une réponse à une publicité, un appel, un rendez-vous ou une note.",
  "Move a deal to contacted, engaged, meeting, closing, won or lost.":
    "Passez une affaire à contacté, intéressé, rendez-vous, proposition, gagné ou perdu.",
  "Ask ChatGPT how your pipeline looks right now.": "Demandez à ChatGPT où en est votre pipeline.",
  "Add custom connector": "Ajouter un connecteur personnalisé",
  "Click connect and sign in with your hub account, then approve access.":
    "Cliquez sur Connecter, connectez-vous avec votre compte, puis approuvez l'accès.",
  "Name it": "Donnez-lui un nom",

  // Removing the company.
  "Remove this company": "Supprimer cette entreprise",
  "Which is why no button in here does it. Removing a workspace is handled by Verkoop Studio, so a mistaken click cannot be the last step. Ask them and it is done the same day. Nothing has been deleted by opening this.":
    "C'est pourquoi aucun bouton ici ne le fait. La suppression d'un espace de travail est gérée par Verkoop Studio, pour qu'un clic par erreur ne soit jamais la dernière étape. Faites-en la demande et c'est fait le jour même. Ouvrir ceci n'a rien supprimé.",
  "Team used to be its own page. It is one group in this list now, because a company with three people does not need a second screen to manage them, and the app still redirects the old link here.":
    "L'équipe avait autrefois sa propre page. C'est désormais un groupe de cette liste, car une entreprise de trois personnes n'a pas besoin d'un second écran pour les gérer, et l'application redirige l'ancien lien ici.",
};

/* ── Helpers for the lines with a figure in them ───────────────────────── */

const plural = (n: string | undefined, one: string, many: string) => (n === "1" ? one : many);

/** The channel marks, as the lead sheet writes them mid-sentence. */
const CHANNEL_FR: Record<string, string> = {
  "email outreach": "la prospection par e-mail",
  linkedin: "LinkedIn",
  "ads and inbound": "une publicité ou une demande entrante",
  "ads / inbound": "une publicité ou une demande entrante",
  referral: "une recommandation",
  "website request": "le formulaire du site",
  "csv import": "un import CSV",
};

const ROLE_FR: Record<string, string> = {
  admin: "administrateur",
  "team leader": "chef d'équipe",
  "sales rep": "commercial",
};

const MONTH_FR: Record<string, string> = {
  January: "janvier",
  February: "février",
  March: "mars",
  April: "avril",
  May: "mai",
  June: "juin",
  July: "juillet",
  August: "août",
  September: "septembre",
  October: "octobre",
  November: "novembre",
  December: "décembre",
  Jan: "janv.",
  Feb: "févr.",
  Mar: "mars",
  Apr: "avr.",
  Jun: "juin",
  Jul: "juil.",
  Aug: "août",
  Sep: "sept.",
  Oct: "oct.",
  Nov: "nov.",
  Dec: "déc.",
};

/** "12 March" or "3 Mar" as the English date formats write them. */
const date = (value: string | undefined) =>
  (value ?? "").replace(/[A-Z][a-z]+/g, (month) => MONTH_FR[month] ?? month);

const age = (value: string | undefined) => {
  const days = (value ?? "").match(/^(\d+) days ago$/);
  if (days) return `il y a ${days[1]} jours`;
  if (value === "today") return "aujourd'hui";
  if (value === "yesterday") return "hier";
  if (value === "never") return "jamais";
  return value ?? "";
};

const label = (value: string | undefined) => {
  const text = value ?? "";
  return FR[text] ?? text;
};

/** Lines with a figure in them, which cannot be looked up as a fixed string. */
export const FR_PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  /* ── The same lines as the Dutch patterns, in the same order ── */
  [/^Question (\d+) of (\d+)$/, (m) => `Question ${m[1]} sur ${m[2]}`],
  [/^Free until (\d+) leads$/, (m) => `Gratuit jusqu'à ${m[1]} leads`],
  [
    /^We sent a link to (.+)\. Open it, then sign in here and your set-up carries on\.$/,
    (m) =>
      `Nous avons envoyé un lien à ${m[1]}. Ouvrez-le, puis connectez-vous ici et la configuration reprend.`,
  ],
  [
    /^(\d+) (?:lead|leads) with no campaign on them$/,
    (m) => `${m[1]} ${plural(m[1], "lead", "leads")} sans campagne`,
  ],
  [/^(.+) a month, for the whole company$/, (m) => `${m[1]} par mois, pour toute l'entreprise`],
  [
    /^(\d+) of (\d+) leads\. (\d+) more and it becomes (.+) a month, excl\. VAT\.$/,
    (m) => `${m[1]} leads sur ${m[2]}. Encore ${m[3]} et ce sera ${m[4]} par mois, hors TVA.`,
  ],
  [
    /^(\d+) leads\. This is the top tier; the price does not go up again\.$/,
    (m) => `${m[1]} leads. C'est le palier le plus élevé ; le prix n'augmentera plus.`,
  ],
  [/^Free up to (\d+) leads$/, (m) => `Gratuit jusqu'à ${m[1]} leads`],
  [
    /^Start a company, free up to (\d+) leads$/,
    (m) => `Créez une entreprise, gratuit jusqu'à ${m[1]} leads`,
  ],
  [/^instead, free up to (\d+) leads\.$/, (m) => `à la place, gratuit jusqu'à ${m[1]} leads.`],
  [/^Nothing to pay until lead (\d+)$/, (m) => `Rien à payer jusqu'au lead ${m[1]}`],
  [/^Free · (\d+) of (\d+) leads left$/, (m) => `Gratuit · ${m[1]} leads restants sur ${m[2]}`],
  [
    /^Free up to (\d+) leads, then (.+) a month, and (.+) over (\d+) leads\. For the whole company, excl\. VAT\. Never per person\.$/,
    (m) =>
      `Gratuit jusqu'à ${m[1]} leads, puis ${m[2]} par mois, et ${m[3]} au-delà de ${m[4]} leads. Pour toute l'entreprise, hors TVA. Jamais par personne.`,
  ],
  [
    /^No card, and nothing counting down\. Nothing is charged until your contact base passes (\d+) leads\.$/,
    (m) =>
      `Pas de carte, et aucun compte à rebours. Rien n'est facturé avant que votre base de contacts dépasse ${m[1]} leads.`,
  ],
  [
    /^(.+), (\d+) (?:person|people)$/,
    (m) => `${m[1]}, ${m[2]} ${plural(m[2], "personne", "personnes")}`,
  ],
  // The search term is the reader's own word; only the sentence around it moves.
  [/^Nothing matches (.+)\.$/, (m) => `Aucun résultat pour ${m[1] ?? ""}.`],
  [/^(\d+) more in (.+)$/, (m) => `encore ${m[1]} dans ${label(m[2])}`],
  [/^on (\d+) companies$/, (m) => `dans ${m[1]} entreprises`],
  [/^Role for (.+)$/, (m) => `Rôle de ${m[1] ?? ""}`],
  [/^uploaded by (.+)$/, (m) => `chargé par ${m[1] ?? ""}`],
  [/^came in through (.+)$/, (m) => `arrivé via ${CHANNEL_FR[m[1] ?? ""] ?? m[1] ?? ""}`],
  [/^(today|yesterday|never|\d+ days ago), (.+)$/, (m) => `${age(m[1])}, ${m[2]}`],
  [/^Last touch (today|yesterday|never|\d+ days ago)$/, (m) => `Dernier contact : ${age(m[1])}`],
  [/^Refreshed (\d+) min ago$/, (m) => `Actualisé il y a ${m[1]} min`],
  [
    /^Everything about (.+), in one list\. Nothing is hidden behind a tab\.$/,
    (m) => `Tout sur ${m[1]}, dans une seule liste. Rien n'est caché derrière un onglet.`,
  ],
  [
    /^(\d+) accounts? · (.+) open$/,
    (m) => `${m[1]} ${plural(m[1], "compte", "comptes")} · ${m[2]} en cours`,
  ],
  [
    /^(\d+) leads?, every document and the whole outreach history go with it\. This one cannot be undone\.$/,
    (m) =>
      `${m[1]} ${plural(m[1], "lead", "leads")}, tous les documents et tout l'historique des contacts disparaissent avec elle. Cette action est irréversible.`,
  ],
  [
    /^(\d+) open prospects, (.+) estimated\. Drag a card to move it\.$/,
    (m) => `${m[1]} prospects ouverts, ${m[2]} estimés. Faites glisser une carte pour la déplacer.`,
  ],
  [
    /^(\d+) of your own, (.+) estimated\. Drag a card to move it\.$/,
    (m) => `${m[1]} à vous, ${m[2]} estimés. Faites glisser une carte pour la déplacer.`,
  ],
  [/^(.+) · all valued$/, (m) => `${m[1]} · tous valorisés`],
  [/^(.+) · (\d+) not valued$/, (m) => `${m[1]} · ${m[2]} sans valeur`],
  [/^(.+), you are the admin$/, (m) => `${m[1]}, vous êtes l'administrateur`],
  [
    /^(\d+) rows, (\d+) columns, separated by (.+)$/,
    (m) =>
      `${m[1]} lignes, ${m[2]} colonnes, séparées par des ${
        { semicolons: "points-virgules", commas: "virgules", tabs: "tabulations" }[m[3] ?? ""] ??
        m[3] ??
        ""
      }`,
  ],
  [
    /^(.+), (\d+) (?:person|people)$/,
    (m) => `${m[1]}, ${m[2]} ${plural(m[2], "personne", "personnes")}`,
  ],
  [/^(\d+) imported · (.+)$/, (m) => `${m[1]} importés · ${m[2]}`],
  [
    /^Nothing is charged today\. We ask for a card so it does not stop working on day (\d+)\.$/,
    (m) =>
      `Rien n'est facturé aujourd'hui. Nous demandons une carte pour que rien ne s'arrête au jour ${m[1]}.`,
  ],
  [
    /^No card now\. Nothing is charged before (.+), and you can stop in one click\.$/,
    (m) =>
      `Pas de carte maintenant. Rien n'est facturé avant le ${date(m[1])}, et vous pouvez arrêter en un clic.`,
  ],
  [
    /^Everyone is included in the (.+)\. Adding people costs nothing, so the only reason to wait is that you are not sure yet\.$/,
    (m) =>
      `Tout le monde est inclus dans la formule ${label(m[1])}. Ajouter des personnes ne coûte rien : la seule raison d'attendre, c'est que vous n'êtes pas encore sûr.`,
  ],
  [
    /^Nobody at your company uses this yet\?$/,
    () => "Personne ne l'utilise encore dans votre entreprise ?",
  ],
  [
    /^Allow pop-ups to open the document\.$/,
    () => "Autorisez les fenêtres pop-up pour ouvrir le document.",
  ],
  [/^(\d+) last full week$/, (m) => `${m[1]} la dernière semaine complète`],
  [
    /^(\d+) active · (\d+) not yet valued$/,
    (m) => `${m[1]} actifs · ${m[2]} pas encore valorisés`,
  ],
  [/^(\d+) won \/ (\d+) closed$/, (m) => `${m[1]} gagnés / ${m[2]} clôturés`],
  [
    /^(\d+) this week, against (\d+) the last full week\.$/,
    (m) => `${m[1]} cette semaine, contre ${m[2]} la dernière semaine complète.`,
  ],
  [/^(\d+) open$/, (m) => `${m[1]} ${plural(m[1], "ouvert", "ouverts")}`],
  [/^(\d+) selected$/, (m) => `${m[1]} ${plural(m[1], "sélectionné", "sélectionnés")}`],
  [/^Select all (\d+)$/, (m) => `Tout sélectionner (${m[1]})`],
  [/^Select (.+)$/, (m) => `Sélectionner ${m[1]}`],
  [/^(\d+) days ago$/, (m) => `il y a ${m[1]} jours`],
  [/^Show the other (\d+)$/, (m) => `Afficher les ${m[1]} autres`],
  [/^Show the other (\d+) companies$/, (m) => `Afficher les ${m[1]} autres entreprises`],
  [/^(\d+) more in (.+)$/, (m) => `encore ${m[1]} dans ${label(m[2])}`],
  [/^(\d+) not valued$/, (m) => `${m[1]} sans valeur`],
  [/^(\d+) of (\d+)$/, (m) => `${m[1]} sur ${m[2]}`],
  [/^(\d+) of 5$/, (m) => `${m[1]} sur 5`],
  [
    /^The bin holds (\d+)$/,
    (m) => `La corbeille contient ${m[1]} ${plural(m[1], "élément", "éléments")}`,
  ],
  [
    /^Showing (\d+) of (\d+) (.+), newest touch first$/,
    (m) => {
      const scope = m[3] ?? "";
      const stage = scope.startsWith("in ") ? scope.slice(3) : "";
      return `Affichage de ${m[1]} sur ${m[2]}${stage ? ` dans ${label(stage)}` : " leads"}, contact le plus récent en premier`;
    },
  ],
  [
    /^(\d+) files? across (\d+) companies$/,
    (m) => `${m[1]} ${plural(m[1], "fichier", "fichiers")} dans ${m[2]} entreprises`,
  ],
  [
    /^(\d+) shown, filtered to (.+)$/,
    (m) =>
      `${m[1]} affichés, filtre : ${{ quotes: "devis", contracts: "contrats" }[m[2] ?? ""] ?? m[2] ?? ""}`,
  ],
  [/^of (\d+) leads$/, (m) => `sur ${m[1]} leads`],
  [/^on (\d+) companies$/, (m) => `dans ${m[1]} entreprises`],
  [/^(\d+) quotes?$/, (m) => `${m[1]} devis`],
  [/^(\d+) contracts?$/, (m) => `${m[1]} ${plural(m[1], "contrat", "contrats")}`],
  [
    /^(\d+) quotes? and (\d+) contracts?$/,
    (m) => `${m[1]} devis et ${m[2]} ${plural(m[2], "contrat", "contrats")}`,
  ],
  [/^(\d+) files?$/, (m) => `${m[1]} ${plural(m[1], "fichier", "fichiers")}`],
  [/^(\d+) accounts?$/, (m) => `${m[1]} ${plural(m[1], "compte", "comptes")}`],
  [/^Question (\d+) of (\d+)$/, (m) => `Question ${m[1]} sur ${m[2]}`],
  [/^Import (\d+) leads$/, (m) => `Importer ${m[1]} leads`],
  [/^(\d+) of (\d+) columns mapped$/, (m) => `${m[1]} colonnes associées sur ${m[2]}`],
  [/^, (\d+) left out$/, (m) => `, ${m[1]} ignorées`],
  [/^(\d+) skipped$/, (m) => `${m[1]} ignorés`],
  [/^(\d+) imported again$/, (m) => `${m[1]} réimportés`],
  [/^(\d+) imported$/, (m) => `${m[1]} importés`],
  [
    /^(\d+) leads imported\. You can undo this for (\d+) days\.$/,
    (m) => `${m[1]} leads importés. Vous pouvez annuler l'import pendant ${m[2]} jours.`,
  ],
  [
    /^(\d+) leads moved to the bin\. Their history went with them\.$/,
    (m) => `${m[1]} leads mis à la corbeille. Leur historique les a suivis.`,
  ],
  [/^(\d+) leads updated$/, (m) => `${m[1]} leads mis à jour`],
  [/^(\d+) leads exported$/, (m) => `${m[1]} leads exportés`],
  [/^Moved to (.+)$/, (m) => `Déplacé vers ${label(m[1])}`],
  [
    /^(\d+) (?:person is|people are) waiting for an account$/,
    (m) =>
      `${m[1]} ${plural(m[1], "personne attend", "personnes attendent")} un compte`,
  ],
  [
    /^(\d+) (?:person|people) asked for an account$/,
    (m) =>
      `${m[1]} ${plural(m[1], "personne a demandé", "personnes ont demandé")} un compte`,
  ],
  [
    /^(\d+) (?:invitation|invitations) still open$/,
    (m) =>
      `${m[1]} ${plural(m[1], "invitation encore ouverte", "invitations encore ouvertes")}`,
  ],
  [/^Decline all (\d+)\?$/, (m) => `Refuser les ${m[1]} ?`],
  [/^Remove (.+)\?$/, (m) => `Retirer ${m[1]} ?`],
  [/^Remove (.+)$/, (m) => `Retirer ${m[1]}`],
  [/^Allow (.+) in$/, (m) => `Autoriser ${m[1]}`],
  [/^Signed in as (.+)$/, (m) => `Connecté en tant que ${m[1]}`],
  [/^(.+) wants to work with your leads$/, (m) => `${m[1]} souhaite travailler avec vos leads`],
  [
    /^Invite (\d+) (?:person|people)$/,
    (m) => `Inviter ${m[1]} ${plural(m[1], "personne", "personnes")}`,
  ],
  [
    /^Stop before day (\d+) and you are never charged$/,
    (m) => `Arrêtez avant le jour ${m[1]} et vous ne payez jamais rien`,
  ],
  [/^Step (\d+) of 5 — (.+)$/, (m) => `Étape ${m[1] ?? "1"} sur 5 : ${label(m[2])}`],
  [/^Step (\d+)\/5$/, (m) => `Étape ${m[1]}/5`],
  [/^Move to (.+)$/, (m) => `Déplacer vers ${label(m[1])}`],
  [/^(\d+) leads exported$/, (m) => `${m[1]} leads exportés`],
  [/^Move (\d+) accounts$/, (m) => `Transférer ${m[1]} comptes`],
  [/^(\d+) accounts moved$/, (m) => `${m[1]} comptes transférés`],
  [/^Unassigned accounts \((\d+)\)$/, (m) => `Comptes non attribués (${m[1]})`],
  [/^(.+) copied$/, (m) => `${m[1]} copié`],

  /* ── Auth and set-up ── */
  [
    /^Start a company, free up to (\d+) leads\.$/,
    (m) => `Créez une entreprise, gratuit jusqu'à ${m[1]} leads.`,
  ],
  [/^Free up to (\d+) leads\. No card\.$/, (m) => `Gratuit jusqu'à ${m[1]} leads. Sans carte.`],
  [/^up to (\d+) leads$/, (m) => `jusqu'à ${m[1]} leads`],
  [
    /^We sent a link to (.+)\. Open it, then sign in and your set-up carries on\.$/,
    (m) =>
      `Nous avons envoyé un lien à ${m[1]}. Ouvrez-le, puis connectez-vous et la configuration reprend.`,
  ],
  [
    /^You joined as (.+)\.$/,
    (m) => `Vous avez rejoint l'équipe en tant que ${ROLE_FR[m[1] ?? ""] ?? m[1] ?? ""}.`,
  ],
  [/^Join (.+)$/, (m) => `Rejoindre ${m[1]}`],
  [/^Creating (.+)$/, (m) => `Création de ${m[1]}`],
  [/^(.+) is ready$/, (m) => `${m[1]} est prêt`],
  [/^(.+), admin$/, (m) => `${m[1]}, administrateur`],

  /* ── Shell ── */
  [/^(\d+) waiting for access$/, (m) => `${m[1]} en attente d'accès`],
  [/^Account: (.+)$/, (m) => `Compte : ${m[1]}`],

  /* ── Leads and lead sheet ── */
  [/^Log a call with (.+)$/, (m) => `Enregistrer un appel avec ${m[1]}`],
  [/^via (.+)$/, (m) => `via ${CHANNEL_FR[m[1] ?? ""] ?? m[1] ?? ""}`],
  [/^(.+)'s estimate$/, (m) => `estimation de ${m[1]}`],
  [
    /^(\d+) contacts?(?: since (.+))?$/,
    (m) =>
      `${m[1]} ${plural(m[1], "contact", "contacts")}${m[2] ? ` depuis le ${date(m[2])}` : ""}`,
  ],

  /* ── Dashboard ── */
  [/^Updated just now$/, () => "Mis à jour à l'instant"],
  [/^Updated (\d+) min ago$/, (m) => `Mis à jour il y a ${m[1]} min`],
  [/^Week of (.+)$/, (m) => `Semaine du ${date(m[1])}`],
  [/^(\d+) in the week of (.+)$/, (m) => `${m[1]} la semaine du ${date(m[2])}`],
  [/^(\d+) without a value$/, (m) => `${m[1]} sans valeur`],
  [/^(\d+) open leads$/, (m) => `${m[1]} ${plural(m[1], "lead ouvert", "leads ouverts")}`],
  [
    /^(\d+) won, last 90 days$/,
    (m) => `${m[1]} ${plural(m[1], "gagné", "gagnés")}, 90 derniers jours`,
  ],
  [/^(\d+) this week$/, (m) => `${m[1]} cette semaine`],

  /* ── Import ── */
  [
    /^Import stopped: (.+) Nothing was overwritten; trying again checks for duplicates once more\.$/,
    (m) =>
      `Import interrompu : ${m[1]} Rien n'a été écrasé ; un nouvel essai vérifie à nouveau les doublons.`,
  ],
  [/^Column (\d+)$/, (m) => `Colonne ${m[1]}`],
  [
    /^Older than (\d+) days, so it can no longer be undone here$/,
    (m) => `Plus de ${m[1]} jours, l'import ne peut donc plus être annulé ici`,
  ],

  /* ── Settings ── */
  [/^(.+) a month$/, (m) => `${m[1]} par mois`],
  [
    /^(.+) loses access to this company\. Their leads and the whole contact history stay; the leads become unassigned so you can give them to someone else\.$/,
    (m) =>
      `${m[1]} perd l'accès à cette entreprise. Ses leads et tout l'historique des contacts restent ; les leads ne sont plus attribués, pour que vous puissiez les confier à quelqu'un d'autre.`,
  ],
  [/^and (\d+) more$/, (m) => `et ${m[1]} de plus`],
  [
    /^(.+) will be told they were not approved\. They can ask again later, and nothing else about their account changes\.$/,
    (m) =>
      `${m[1]} sera informé que la demande n'a pas été approuvée. Une nouvelle demande reste possible plus tard, et rien d'autre ne change pour le compte.`,
  ],
  [/^Invitation emailed to (.+)\.$/, (m) => `Invitation envoyée par e-mail à ${m[1]}.`],
  [
    /^Invitation created for (.+), but the email could not be confirmed\.$/,
    (m) => `Invitation créée pour ${m[1]}, mais l'envoi de l'e-mail n'a pas pu être confirmé.`,
  ],
  [/^good until (.+)$/, (m) => `valable jusqu'au ${date(m[1])}`],
  [
    /^Everything in this workspace would go: (\d+) leads?, every quote and contract, every logged call and every person's access\. Nothing could bring it back\.$/,
    (m) =>
      `Tout le contenu de cet espace de travail disparaîtrait : ${m[1]} ${plural(m[1], "lead", "leads")}, tous les devis et contrats, tous les appels enregistrés et l'accès de chaque personne. Rien ne pourrait le récupérer.`,
  ],

  // Last, because it is the widest: an aria-label such as "Open Acme".
  [/^Open (.+)$/, (m) => `Ouvrir ${m[1]}`],
];

// Tabs, cards and controls added with the redesign.
Object.assign(FR, {
  "Open leads by stage": "Leads ouverts par étape",
  "Gone quiet": "Sans nouvelles",
  "See all": "Tout voir",
  "Every open lead was touched this week.": "Chaque lead ouvert a été contacté cette semaine.",
  List: "Liste",
  Board: "Tableau",
  Activity: "Activité",
  Details: "Détails",
  Files: "Fichiers",
  General: "Général",
  Team: "Équipe",
  Integrations: "Intégrations",
  History: "Historique",
  All: "Tout",
  Quotes: "Devis",
  Contracts: "Contrats",
  Language: "Langue",
  You: "Vous",
  Appearance: "Apparence",
  Stage: "Étape",
  Assistants: "Assistants",
  "Drop a CSV here, or choose one. Up to a few thousand rows at a time.": "Déposez un CSV ici ou choisissez-en un. Jusqu'à quelques milliers de lignes à la fois.",
  Light: "Clair",
  Dark: "Sombre",
  optional: "facultatif",
  "Send the quote, call back, visit the showroom": "Envoyer le devis, rappeler, visite du showroom",
  "Set next step": "Fixer l'étape suivante",
  Update: "Mettre à jour",
  Tomorrow: "Demain",
  "Light or dark, on this device.": "Clair ou sombre, sur cet appareil.",
});
FR_PATTERNS.unshift([/^(\d+) days$/, (m) => `${m[1]} jours`]);
FR_PATTERNS.unshift([/^In (\d+) days$/, (m) => `Dans ${m[1]} jours`], [/^(\d+) days? late$/, (m) => `${m[1]} ${m[1] === "1" ? "jour" : "jours"} de retard`]);

Object.assign(FR, { "open pipeline": "pipeline ouvert", "no value": "sans valeur" });
Object.assign(FR, {
  Priority: "Prioritaire",
  "No owner yet": "Pas encore de responsable",
  "Loading the board": "Chargement du tableau",
  Ads: "Publicités",
  Referral: "Recommandation",
});
FR_PATTERNS.unshift([/^(\d+) days quiet$/, (m) => `${m[1]} jours sans contact`]);
Object.assign(FR, { weighted: "pondéré", "No next step yet": "Pas encore de prochaine étape" });
FR_PATTERNS.unshift([/^(\d+)% likely$/, (m) => `${m[1]} % de chances`]);
Object.assign(FR, { "Sort by": "Trier par", Order: "Ordre", Ascending: "Croissant", Descending: "Décroissant", "Latest upload": "Dernier envoi", "Deal value": "Valeur du deal", Company: "Entreprise" });
Object.assign(FR, { "What each role can do": "Ce que chaque rôle peut faire", "Everyone sees the same pipeline. The role decides who can change someone else’s lead, invite people and import.": "Tout le monde voit le même pipeline. Le rôle décide qui peut modifier le lead d’un autre, inviter et importer." });
Object.assign(FR, { "How the plan works": "Comment fonctionne l’abonnement" });
Object.assign(FR, { "Leads with at least one quote or contract uploaded.": "Leads avec au moins un devis ou contrat importé." });
Object.assign(FR, { Add: "Ajouter", "PDF or Word. It shows up on the Documents page too.": "PDF ou Word. Il apparaît aussi sur la page Documents.", Everyone: "Tout le monde", Me: "Moi", "Nobody yet": "Personne encore", Team: "Équipe", Channel: "Canal", All: "Tous", "All channels": "Tous les canaux" });
FR_PATTERNS.unshift([/^(\d+) of (\d+) filled$/, (m) => `${m[1]} sur ${m[2]} remplis`]);

// Insight pages: Coming up, Activities, Team, Forecast, Sources.
Object.assign(FR, {
  "Coming up": "À venir", Activities: "Activités", Forecast: "Prévisions", Sources: "Sources", Insights: "Analyses",
  "Invite teammates": "Inviter des collègues", "Invite someone": "Inviter quelqu’un",
  Overdue: "En retard", "Due today": "Aujourd’hui", "This week": "Cette semaine", "No next step": "Sans prochaine étape",
  "past their day": "date dépassée", "on today's list": "sur la liste du jour", "today to Sunday": "d’aujourd’hui à dimanche",
  Today: "Aujourd’hui", Tomorrow: "Demain", "Later this week": "Plus tard cette semaine", Later: "Plus tard",
  "No next step yet": "Pas encore de prochaine étape", "All leads": "Tous les leads", Plan: "Planifier",
  "Nothing planned": "Rien de prévu", "Every open lead has a plan.": "Chaque lead ouvert a un plan.",
  "Step done": "Étape faite", "Move to tomorrow": "Reporter à demain", "Move to next Monday": "Reporter à lundi", Done: "Fait",
  "No step written": "Aucune étape écrite", "Reading your next steps…": "Lecture de vos prochaines étapes…",
  Person: "Personne", Kind: "Type", "All kinds": "Tous les types", Period: "Période",
  Logged: "Enregistré", Calls: "Appels", Emails: "E-mails", Meetings: "Rendez-vous",
  "Activity per day": "Activité par jour", "Activity per week": "Activité par semaine", "By kind": "Par type", Log: "Journal",
  Inbound: "Entrant", "Nothing logged yet": "Rien d’enregistré", "Nothing logged in this period.": "Rien d’enregistré sur cette période.",
  Yesterday: "Hier", "Reading the activity log…": "Lecture du journal…",
  People: "Personnes", Won: "Gagné", "Quiet leads": "Leads silencieux", "7 days or more": "7 jours ou plus",
  Leaderboard: "Classement", "Open leads": "Leads ouverts", "Open value": "Valeur ouverte", Quiet: "Silencieux",
  "Activity per person": "Activité par personne", "Who holds the pipeline": "Qui porte le pipeline",
  "Leading this period": "En tête sur la période", "Reading the team…": "Lecture de l’équipe…",
  "Open pipeline": "Pipeline ouvert", Weighted: "Pondéré", "Won this quarter": "Gagné ce trimestre", "Win rate": "Taux de réussite",
  "closed in 90 days": "clôturés en 90 jours", "value × chance to close": "valeur × chance de conclure",
  "By stage": "Par étape", "By owner": "Par responsable", "Most likely to land": "Les plus probables",
  Owner: "Responsable", Leads: "Leads", Open: "Ouverts",
  "Reading the pipeline…": "Lecture du pipeline…", "Most value won": "Plus de valeur gagnée", "Best win rate": "Meilleur taux",
  Campaigns: "Campagnes", "By channel": "Par canal", "By campaign": "Par campagne", Campaign: "Campagne",
  "Value won": "Valeur gagnée", "nothing won yet": "rien de gagné", "needs 2 closed deals": "2 affaires clôturées requises",
  "Reading where leads come from…": "Lecture des sources…", Priority: "Priorité", Company: "Entreprise", Contact: "Contact",
  "Star this lead": "Marquer ce lead", Starred: "Marqué", "Remove the star": "Retirer la marque",
  "Key account": "Compte clé", High: "Haute", Medium: "Moyenne", Low: "Basse", Cold: "Froid",
});
FR_PATTERNS.unshift(
  [/^(\d+) next steps planned, (\d+) overdue$/, (m) => `${m[1]} prochaines étapes prévues, ${m[2]} en retard`],
  [/^of (\d+) open leads$/, (m) => `sur ${m[1]} leads ouverts`],
  [/^(\d+) days? late$/, (m) => `${m[1]} j de retard`],
  [/^Moved to (.+)$/, (m) => `Reporté à ${m[1] === "tomorrow" ? "demain" : "lundi prochain"}`],
  [/^and (\d+) more, by value$/, (m) => `et ${m[1]} de plus, par valeur`],
  [/^(\d+) logged in the last (\d+) days$/, (m) => `${m[1]} enregistrés sur ${m[2]} jours`],
  [/^Last (\d+) days$/, (m) => `${m[1]} derniers jours`],
  [/^last (\d+) days$/, (m) => `${m[1]} derniers jours`],
  [/^(\d+) in (\d+) days$/, (m) => `${m[1]} en ${m[2]} jours`],
  [/^in (\d+) days$/, (m) => `en ${m[1]} jours`],
  [/^(\d+) items$/, (m) => `${m[1]} éléments`],
  [/^Show (\d+) more$/, (m) => `Afficher ${m[1]} de plus`],
  [/^(\d+) people working leads$/, (m) => `${m[1]} personnes sur des leads`],
  [/^(\d+) in the workspace$/, (m) => `${m[1]} dans l’espace`],
  [/^(\d+) deals? in (\d+) days$/, (m) => `${m[1]} affaires en ${m[2]} jours`],
  [/^won from (\d+) deals?$/, (m) => `gagné sur ${m[1]} affaires`],
  [/^(\d+) deals$/, (m) => `${m[1]} affaires`],
  [/^(.+) expected from (.+) open$/, (m) => `${m[1]} attendus sur ${m[2]} ouverts`],
  [/^(\d+) channels, (\d+) campaigns$/, (m) => `${m[1]} canaux, ${m[2]} campagnes`],
  [/^(\d+) channels$/, (m) => `${m[1]} canaux`],
  [/^(\d+) leads without one$/, (m) => `${m[1]} leads sans`],
  [/^(\d+)% of closed$/, (m) => `${m[1]} % des clôturés`],
);
Object.assign(FR, { called: "a appelé", emailed: "a écrit à", "messaged on LinkedIn": "a contacté sur LinkedIn", met: "a rencontré", "logged an inbound from": "a reçu une demande de", "added a note on": "a noté sur", Someone: "Quelqu’un", "a removed lead": "un lead supprimé" });
FR_PATTERNS.unshift([/^Week of (.+)$/, (m) => `Semaine du ${m[1]}`]);
Object.assign(FR, { logged: "enregistrés", won: "gagné", lead: "lead", leads: "leads" });
FR_PATTERNS.unshift([/^won from 1 deal$/, () => "gagné sur 1 affaire"]);
Object.assign(FR, { "1 deal": "1 affaire" });
Object.assign(FR, {
  "Change password": "Changer le mot de passe", "Confirm the current one, then choose a new one.": "Confirmez l’actuel, puis choisissez-en un nouveau.",
  "Confirm it's you": "Confirmez que c’est vous", "New password": "Nouveau mot de passe", Done: "Terminé", Steps: "Étapes",
  "Enter the password you use now. This keeps anyone at an unlocked screen from changing it.": "Saisissez votre mot de passe actuel. Personne ne peut ainsi le changer depuis un écran déverrouillé.",
  "Current password": "Mot de passe actuel", Cancel: "Annuler", Continue: "Continuer", "Checking…": "Vérification…",
  "That is not your current password.": "Ce n’est pas votre mot de passe actuel.",
  "Choose a new password": "Choisissez un nouveau mot de passe",
  "Use something you do not use anywhere else. A password manager can make one for you.": "Utilisez-en un que vous n’utilisez nulle part ailleurs. Un gestionnaire de mots de passe peut en créer un.",
  Strength: "Robustesse", "Type it again": "Saisissez-le à nouveau", "At least 12 characters": "Au moins 12 caractères", "Both entries match": "Les deux saisies correspondent",
  "Not the same as the current one": "Différent de l’actuel", "not yet": "pas encore", done: "fait",
  "Sign out on my other devices": "Me déconnecter de mes autres appareils",
  "Anyone signed in elsewhere has to sign in again with the new password.": "Toute session ouverte ailleurs devra se reconnecter avec le nouveau mot de passe.",
  Back: "Retour", "Saving…": "Enregistrement…", "Check your email": "Consultez vos e-mails", "Code from the email": "Code reçu par e-mail",
  "Send a new code": "Envoyer un nouveau code", "New code sent": "Nouveau code envoyé", "Save password": "Enregistrer le mot de passe",
  "Password changed": "Mot de passe changé", "Use the new password next time you sign in.": "Utilisez le nouveau mot de passe à votre prochaine connexion.",
  "Your other devices are signed out.": "Vos autres appareils sont déconnectés.", "Your other devices stay signed in.": "Vos autres appareils restent connectés.",
  "Pick a password you have not used here before.": "Choisissez un mot de passe que vous n’avez pas encore utilisé ici.",
  "That password is too easy to guess. Make it longer or mix in other characters.": "Ce mot de passe est trop facile à deviner. Allongez-le ou variez les caractères.",
  "Too short": "Trop court", Good: "Correct", Strong: "Robuste",
});
FR_PATTERNS.unshift([/^We sent a one-time code to (.+)\. Enter it to save the new password\.$/, (m) => `Nous avons envoyé un code à usage unique à ${m[1]}. Saisissez-le pour enregistrer le nouveau mot de passe.`]);

Object.assign(FR, { "Enter the one-time code we just emailed you. It saves the new password.": "Saisissez le code à usage unique que nous venons de vous envoyer. Il enregistre le nouveau mot de passe." });
Object.assign(FR, { Verify: "Vérifier" });
Object.assign(FR, {
  "Selected leads": "Leads sélectionnés", selected: "sélectionnés", "Move stage": "Changer d’étape", "Assign owner": "Attribuer",
  "Clear the selection": "Effacer la sélection", Clear: "Effacer", Undo: "Annuler", "Put back": "Rétabli",
  "Some leads could not be put back": "Certains leads n’ont pas pu être rétablis", "1 lead updated": "1 lead mis à jour",
  "Not contacted yet": "Pas encore contacté", "First touch done": "Premier contact fait", "They replied": "Ils ont répondu",
  "A meeting is set": "Un rendez-vous est fixé", "Offer sent": "Offre envoyée", "Deal signed": "Affaire signée", "Not going ahead": "Ne se fera pas",
  You: "Vous",
  "Rotate the form token": "Renouveler le jeton du formulaire", "Rotate the reporting token": "Renouveler le jeton de reporting",
  "A new token replaces the current one straight away.": "Un nouveau jeton remplace l’actuel immédiatement.",
  "Your website form stops sending leads until its snippet has the new token.": "Votre formulaire n’envoie plus de leads tant que son extrait n’a pas le nouveau jeton.",
  "Anything else using the old token stops working too.": "Tout ce qui utilise l’ancien jeton cesse aussi de fonctionner.",
  "Current stops receiving your sales data until you connect it again.": "Current ne reçoit plus vos données de vente tant que vous ne le reconnectez pas.",
  "Slide to rotate": "Glissez pour renouveler", "Slide to change": "Glissez pour changer", "Change role": "Changer le rôle",
  "Their access changes the moment you confirm.": "Son accès change dès que vous confirmez.", "Rotate it": "Renouveler", "Rotating…": "Renouvellement…",
  "This page could not load": "Cette page n’a pas pu se charger", "Check your connection, then try again.": "Vérifiez votre connexion, puis réessayez.",
  "Try again": "Réessayer",
});
FR_PATTERNS.unshift(
  [/^Move (\d+) to$/, (m) => `Déplacer ${m[1]} vers`],
  [/^Give (\d+) to$/, (m) => `Attribuer ${m[1]} à`],
  [/^Export (\d+)$/, (m) => `Exporter ${m[1]}`],
  [/^Select all (\d+)$/, (m) => `Tout sélectionner (${m[1]})`],
  [/^(\d+) leads updated$/, (m) => `${m[1]} leads mis à jour`],
  [/^Make (.+) admin$/, (m) => `Nommer ${m[1]} administrateur`],
  [/^Make (.+) team leader$/, (m) => `Nommer ${m[1]} chef d’équipe`],
  [/^Make (.+) sales rep$/, (m) => `Nommer ${m[1]} commercial`],
);

// First run on the navy set-up card, and the empty seat in owner menus
Object.assign(FR, {
  "Finish setting up": "Terminez la configuration",
  "A CSV from a trade show, LinkedIn or an old spreadsheet": "Un CSV d’un salon, de LinkedIn ou d’un ancien tableur",
  "Everyone is included in the price": "Tout le monde est inclus dans le prix",
  "Leads arrive on their own": "Les leads arrivent tout seuls",
  "Your leads appear here.": "Vos leads apparaissent ici.",
  "Add one by hand, import a list, or put the form on your site so they arrive on their own.":
    "Ajoutez-en un à la main, importez une liste ou placez le formulaire sur votre site pour qu’ils arrivent tout seuls.",
  "Get the form": "Obtenir le formulaire",
  Invite: "Inviter",
  Import: "Importer",
});
FR_PATTERNS.unshift(
  [/^(\d+) of (\d+) done$/, (m) => `${m[1]} sur ${m[2]} terminées`],
  [/^(\d+) of (\d+) set-up steps done$/, (m) => `${m[1]} étapes de configuration sur ${m[2]} terminées`],
);
