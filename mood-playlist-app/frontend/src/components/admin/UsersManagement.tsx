// import React, { useState, useEffect } from 'react';
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Users, Shield, User, Crown } from 'lucide-react';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// interface UserRole {
//   id: string;
//   user_id: string;
//   role: 'admin' | 'moderator' | 'user';
//   created_at: string;
// }

// interface MoodSession {
//   id: string;
//   user_id: string;
//   detected_mood: string;
//   confidence_score: number;
//   created_at: string;
// }

// const UsersManagement: React.FC = () => {
//   const [userRoles, setUserRoles] = useState<UserRole[]>([]);
//   const [moodSessions, setMoodSessions] = useState<MoodSession[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { toast } = useToast();

//   useEffect(() => {
//     fetchData();
//   }, []);

//   const fetchData = async () => {
//     try {
//       const [rolesResult, sessionsResult] = await Promise.all([
//         supabase.from('user_roles').select('*').order('created_at', { ascending: false }),
//         supabase.from('mood_sessions').select('*').order('created_at', { ascending: false }).limit(100)
//       ]);

//       if (rolesResult.error) throw rolesResult.error;
//       if (sessionsResult.error) throw sessionsResult.error;

//       setUserRoles(rolesResult.data || []);
//       setMoodSessions(sessionsResult.data || []);
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       toast({
//         title: "Error",
//         description: "Failed to fetch user data",
//         variant: "destructive",
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const updateUserRole = async (userId: string, newRole: 'admin' | 'moderator' | 'user') => {
//     try {
//       // First, check if user already has a role
//       const existingRole = userRoles.find(ur => ur.user_id === userId);

//       if (existingRole) {
//         const { error } = await supabase
//           .from('user_roles')
//           .update({ role: newRole })
//           .eq('user_id', userId);

//         if (error) throw error;
//       } else {
//         const { error } = await supabase
//           .from('user_roles')
//           .insert([{ user_id: userId, role: newRole }]);

//         if (error) throw error;
//       }

//       toast({
//         title: "Success",
//         description: `User role updated to ${newRole}`,
//       });

//       fetchData();
//     } catch (error) {
//       console.error('Error updating user role:', error);
//       toast({
//         title: "Error",
//         description: "Failed to update user role",
//         variant: "destructive",
//       });
//     }
//   };

//   const getRoleIcon = (role: string) => {
//     switch (role) {
//       case 'admin':
//         return <Crown className="w-4 h-4" />;
//       case 'moderator':
//         return <Shield className="w-4 h-4" />;
//       default:
//         return <User className="w-4 h-4" />;
//     }
//   };

//   const getRoleColor = (role: string) => {
//     switch (role) {
//       case 'admin':
//         return 'bg-red-500/20 text-red-400 border-red-500/20';
//       case 'moderator':
//         return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20';
//       default:
//         return 'bg-blue-500/20 text-blue-400 border-blue-500/20';
//     }
//   };

//   // Group mood sessions by user
//   const userMoodSummary = moodSessions.reduce((acc, session) => {
//     if (!acc[session.user_id]) {
//       acc[session.user_id] = {
//         sessionCount: 0,
//         moods: {} as Record<string, number>,
//         lastSession: session.created_at,
//       };
//     }

//     acc[session.user_id].sessionCount++;
//     acc[session.user_id].moods[session.detected_mood] =
//       (acc[session.user_id].moods[session.detected_mood] || 0) + 1;

//     return acc;
//   }, {} as Record<string, any>);

//   if (loading) {
//     return (
//       <Card className="bg-white/10 backdrop-blur-md border-white/20">
//         <CardContent className="p-6">
//           <div className="animate-pulse space-y-4">
//             {[...Array(3)].map((_, i) => (
//               <div key={i} className="h-16 bg-white/20 rounded"></div>
//             ))}
//           </div>
//         </CardContent>
//       </Card>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       <div>
//         <h2 className="text-2xl font-bold text-white">Users Management</h2>
//         <p className="text-white/70">Manage user roles and view activity</p>
//       </div>

//       {/* User Roles */}
//       <Card className="bg-white/10 backdrop-blur-md border-white/20">
//         <CardHeader>
//           <CardTitle className="text-white">User Roles</CardTitle>
//           <CardDescription className="text-white/70">
//             Manage user permissions and roles
//           </CardDescription>
//         </CardHeader>
//         <CardContent>
//           <div className="space-y-4">
//             {userRoles.map((userRole) => (
//               <div key={userRole.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
//                 <div className="flex items-center gap-4">
//                   <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
//                     {getRoleIcon(userRole.role)}
//                   </div>
//                   <div>
//                     <h3 className="text-white font-medium">{userRole.user_id}</h3>
//                     <p className="text-white/70 text-sm">
//                       Created: {new Date(userRole.created_at).toLocaleDateString()}
//                     </p>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <Badge className={getRoleColor(userRole.role)}>
//                     {userRole.role}
//                   </Badge>
//                   <Select
//                     value={userRole.role}
//                     onValueChange={(value: 'admin' | 'moderator' | 'user') =>
//                       updateUserRole(userRole.user_id, value)
//                     }
//                   >
//                     <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
//                       <SelectValue />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-900 border-white/20">
//                       <SelectItem value="user" className="text-white hover:bg-white/10">User</SelectItem>
//                       <SelectItem value="moderator" className="text-white hover:bg-white/10">Moderator</SelectItem>
//                       <SelectItem value="admin" className="text-white hover:bg-white/10">Admin</SelectItem>
//                     </SelectContent>
//                   </Select>
//                 </div>
//               </div>
//             ))}
//             {userRoles.length === 0 && (
//               <div className="text-center py-8">
//                 <Users className="w-12 h-12 text-white/30 mx-auto mb-4" />
//                 <p className="text-white/70">No user roles found.</p>
//               </div>
//             )}
//           </div>
//         </CardContent>
//       </Card>

//       {/* User Activity */}
//       <Card className="bg-white/10 backdrop-blur-md border-white/20">
//         <CardHeader>
//           <CardTitle className="text-white">User Activity</CardTitle>
//           <CardDescription className="text-white/70">
//             Recent mood detection sessions and user activity
//           </CardDescription>
//         </CardHeader>
//         <CardContent>
//           <div className="space-y-4">
//             {Object.entries(userMoodSummary).map(([userId, summary]) => (
//               <div key={userId} className="p-4 bg-white/5 rounded-lg">
//                 <div className="flex items-center justify-between mb-3">
//                   <div className="flex items-center gap-3">
//                     <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center">
//                       <User className="w-4 h-4 text-white" />
//                     </div>
//                     <div>
//                       <h3 className="text-white font-medium">{userId.slice(0, 8)}...</h3>
//                       <p className="text-white/70 text-sm">
//                         {summary.sessionCount} sessions • Last active: {new Date(summary.lastSession).toLocaleDateString()}
//                       </p>
//                     </div>
//                   </div>
//                 </div>
//                 <div className="flex flex-wrap gap-2">
//                   {Object.entries(summary.moods).map(([mood, count]) => (
//                     <Badge key={mood} variant="outline" className="border-white/20 text-white/70">
//                       {mood}: {count as number}
//                     </Badge>
//                   ))}
//                 </div>
//               </div>
//             ))}
//             {Object.keys(userMoodSummary).length === 0 && (
//               <div className="text-center py-8">
//                 <Users className="w-12 h-12 text-white/30 mx-auto mb-4" />
//                 <p className="text-white/70">No user activity found.</p>
//               </div>
//             )}
//           </div>
//         </CardContent>
//       </Card>
//     </div>
//   );
// };

// export default UsersManagement;
