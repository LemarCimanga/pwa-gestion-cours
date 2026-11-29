import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Démarrage de l'initialisation de la PRODUCTION...");

  // ==========================================
  // 1. ANNÉE ACADÉMIQUE
  // ==========================================
  const annee = await prisma.anneeAcademique.upsert({
    where: { libelle: "2026-2027" },
    update: {},
    create: { libelle: "2026-2027", isActive: true, isClosed: false },
  });

  // ==========================================
  // 2. CLASSES (AUDITOIRES)
  // ==========================================
  const classes = [
    { nom: "L1 Informatique Appliquée", code: "L1-INFO-APP" },
    { nom: "L2 Informatique Appliquée", code: "L2-INFO-APP" },
    { nom: "L2 TELECOM/A", code: "L2-TELECOM-A" },
    { nom: "L2 ELECTRONIQUE", code: "L2-ELEC" },
  ];

  for (const c of classes) {
    await prisma.classe.upsert({
      where: { code_anneeAcademiqueId: { code: c.code, anneeAcademiqueId: annee.id } },
      update: { nom: c.nom },
      create: { nom: c.nom, code: c.code, anneeAcademiqueId: annee.id },
    });
  }

  // ==========================================
  // 3. SALLES (À modifier plus tard par l'admin)
  // ==========================================
  await prisma.salle.upsert({
    where: { nom: "Auditoire Principal" },
    update: {},
    create: { nom: "Auditoire Principal", capacite: 100 },
  });

  // ==========================================
  // 4. PROFESSEUR
  // ==========================================
  const profHash = await bcrypt.hash("Lumbumbu@022", 12);
  await prisma.adminUser.upsert({
    where: { email: "lumbumbuguenael6@gmail.com" },
    update: { passwordHash: profHash },
    create: { 
      email: "lumbumbuguenael6@gmail.com", 
      nom: "Lumbumbu", 
      prenom: "Guenael", 
      passwordHash: profHash, 
      role: "PROF", 
      isActive: true 
    },
  });

  // ==========================================
  // 5. STAFF (Il y en a deux)
  // ==========================================
  const lemarHash = await bcrypt.hash("Jlemar@022", 12);
  await prisma.adminUser.upsert({
    where: { email: "jeanlemar132@gmail.com" },
    update: { passwordHash: lemarHash },
    create: { 
      email: "jeanlemar132@gmail.com", 
      nom: "Cimanga Mbuyamba", 
      prenom: "Lemar", 
      passwordHash: lemarHash, 
      role: "STAFF", 
      isActive: true 
    },
  });

  const bienfaitHash = await bcrypt.hash("Bienfait@017", 12);
  await prisma.adminUser.upsert({
    where: { email: "bienfaitiyo36@gmail.com" },
    update: { passwordHash: bienfaitHash },
    create: { 
      email: "bienfaitiyo36@gmail.com", 
      nom: "Boyau Iyo", 
      prenom: "Bienfait", 
      passwordHash: bienfaitHash, 
      role: "STAFF", 
      isActive: true 
    },
  });

  // ==========================================
  // 6. NETTOYAGE DES COMPTES DE TEST
  // ==========================================
  const testStudent = await prisma.etudiant.findUnique({
    where: { email: "lemar@cabinet.test" }
  });
  
  if (testStudent) {
    await prisma.inscription.deleteMany({
      where: { etudiantId: testStudent.id }
    });
    await prisma.etudiant.delete({
      where: { id: testStudent.id }
    });
    console.log("Compte étudiant de test supprimé.");
  }

  console.log("✅ Base de données initialisée pour la PRODUCTION !");
  console.log("-----------------------------------------");
  console.log("COMPTES ADMIN :");
  console.log("PROF    : lumbumbuguenael6@gmail.com / Lumbumbu@022");
  console.log("STAFF 1 : jeanlemar132@gmail.com / Jlemar@022");
  console.log("STAFF 2 : bienfaitiyo36@gmail.com / Bienfait@017");
  console.log("-----------------------------------------");
}

main()
  .catch((e) => { 
    console.error("Erreur :", e); 
    process.exit(1); 
  })
  .finally(async () => { 
    await prisma.$disconnect(); 
  });