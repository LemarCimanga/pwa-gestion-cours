import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, AuthError } from '@/lib/auth/rbac'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Protection de la route
    await requireAuth(['PROF', 'STAFF'])
    
    const resolvedParams = await params
    const classeId = resolvedParams.id

    // 2. Récupération de la classe avec toutes ses données liées
    const classe = await prisma.classe.findUnique({
      where: { id: classeId },
      include: {
        anneeAcademique: true,
        cours: {
          orderBy: { titre: 'asc' }
        },
        horaires: {
          include: {
            cours: true,
            salle: true
          },
          orderBy: [{ jourSemaine: 'asc' }, { heureDebut: 'asc' }]
        },
        _count: {
          select: { inscriptions: true }
        }
      }
    })

    if (!classe) {
      return NextResponse.json({ error: 'Classe introuvable.' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: classe })

  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    console.error('Erreur lors de la récupération de la classe:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur.' }, { status: 500 })
  }
}