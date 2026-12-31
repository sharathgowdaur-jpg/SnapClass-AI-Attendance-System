import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { PortalHomeComponent } from './pages/portal-home/portal-home.component';
import { StudentComponent } from './pages/student/student.component';
import { TeacherComponent } from './pages/teacher/teacher.component';

export const routes: Routes = [
  { path: '', component: LandingComponent, title: 'SnapClass | AI Powered Attendance System' },
  { path: 'app', component: PortalHomeComponent, title: 'SnapClass | Choose Portal' },
  { path: 'app/student', component: StudentComponent, title: 'SnapClass | Student Portal' },
  { path: 'app/teacher', component: TeacherComponent, title: 'SnapClass | Teacher Portal' },
  { path: '**', redirectTo: '' },
];
