"use client"

import { useMemoFirebase, useCollection, useFirestore, useUser, useDoc } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { collection, doc, deleteDoc } from "firebase/firestore"
import { Users, Mail, Calendar, Loader2, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/hooks/use-toast"

export default function StaffDirectoryPage() {
  const { user } = useUser()
  const db = useFirestore()

  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  const staffQuery = useMemoFirebase(() => {
    if (!user || !hiProfile || !db) return null
    return collection(db, "hospitalIncharges")
  }, [user, hiProfile, db])

  const { data: staffList, isLoading: isStaffLoading } = useCollection(staffQuery)

  const handleDeleteStaff = async (staffId: string) => {
    if (!db) return
    if (staffId === user?.uid) {
      toast({ 
        variant: "destructive", 
        title: "Action Denied", 
        description: "You cannot delete your own profile from the directory here." 
      })
      return
    }
    
    try {
      await deleteDoc(doc(db, "hospitalIncharges", staffId))
      toast({ 
        title: "Staff Removed", 
        description: "The staff member has been removed from the directory." 
      })
    } catch (e: any) {
      toast({ 
        variant: "destructive", 
        title: "Error", 
        description: e.message 
      })
    }
  }

  if (isHiLoading || isStaffLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    )
  }

  if (!hiProfile) {
    return <AppLayout>Unauthorized. This page is for staff only.</AppLayout>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <Users className="h-8 w-8 text-secondary" />
            Staff Directory
          </h1>
          <p className="text-muted-foreground mt-2">
            Viewing all registered Hospital Incharges and administrative staff.
          </p>
        </div>

        <Card className="border-none shadow-sm bg-white overflow-hidden rounded-3xl">
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[300px]">Name</TableHead>
                  <TableHead>Email Address</TableHead>
                  <TableHead>Registered Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffList?.map((staff) => (
                  <TableRow key={staff.id} className="hover:bg-accent/20 transition-colors group">
                    <TableCell className="font-bold text-primary py-4">
                      <div className="flex items-center gap-2">
                        {staff.name}
                        {staff.id === user?.uid && (
                          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded">You</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                       <div className="flex items-center gap-2">
                         <Mail className="h-4 w-4 text-secondary" />
                         {staff.email}
                       </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                       <div className="flex items-center gap-2">
                         <Calendar className="h-4 w-4 text-secondary" />
                         {staff.dateCreated ? new Date(staff.dateCreated).toLocaleDateString() : 'N/A'}
                       </div>
                    </TableCell>
                    <TableCell className="text-right">
                       <div className="flex items-center justify-end gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary/10 text-secondary border border-secondary/20">
                          <ShieldCheck className="h-3 w-3 mr-1" /> Active
                        </span>
                        {staff.id !== user?.uid && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                            onClick={() => handleDeleteStaff(staff.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                       </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {(!staffList || staffList.length === 0) && (
              <div className="p-20 text-center text-muted-foreground">
                No staff members found in the directory.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}