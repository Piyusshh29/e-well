import { Box, Typography } from "@mui/material";
import { Psychology } from "@mui/icons-material";
import PageHeader from "../components/PageHeader";
import SoftCard from "../components/SoftCard";

export default function TeacherDashboard() {
  return (
    <Box sx={{ maxWidth: 1100 }}>
      <PageHeader
        title="Campus stress"
        subtitle="Counts only. Student names stay private."
        icon={<Psychology />}
      />
      <SoftCard sx={{ p: 2.5 }}>
        <Typography variant="h6">Staff home</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          You are signed in as campus staff.
        </Typography>
      </SoftCard>
    </Box>
  );
}
