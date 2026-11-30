import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, AuthError } from '@/lib/auth/rbac'
import { logAction } from '@/lib/audit/log'

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Vérification des droits (Seul le PROF ou le STAFF peut faire ça)
    const admin = await requireAuth(['PROF', 'STAFF'])
    const resolvedParams = await params
    const roomId = resolvedParams.id
    const ip = req.headers.get('x-forwarded-for') || 'unknown-ip'

    // 2. Vérifier si la salle existe
    const salle = await prisma.salle.findUnique({
      where: { id: roomId }
    })

    if (!salle) {
      return NextResponse.json({ error: 'Salle introuvable.' }, { status: 404 })
    }

    // 3. Vérifier si la salle est utilisée dans un horaire
    const horairesLies = await prisma.horaire.findFirst({
      where: { salleId: roomId }
    })

    if (horairesLies) {
      return NextResponse.json(
        { error: 'Impossible de supprimer cette salle car elle est déjà utilisée dans l\'emploi du temps.' },
        { status: 409 }
      )
    }

    // 4. Suppression
    await prisma.salle.delete({
      where: { id: roomId }
    })

    // 5. Audit log
    await logAction({
      adminUserId: admin.id,
      action: 'ROOM_DELETED',
      entityType: 'Salle',
      entityId: roomId,
      details: { nom: salle.nom },
      ipAddress: ip
    })

    return NextResponse.json({ success: true, message: 'Salle supprimée avec succès.' })

  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    console.error('Erreur lors de la suppression de la salle:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur.' }, { status: 500 })
  }
}