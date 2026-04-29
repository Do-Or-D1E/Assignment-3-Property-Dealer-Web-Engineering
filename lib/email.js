import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendNewLeadEmail(lead, adminEmail) {
  const priorityColor = lead.priority === 'High' ? '#ef4444' : lead.priority === 'Medium' ? '#f59e0b' : '#22c55e';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%); padding: 30px; border-radius: 12px 12px 0 0;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px;">🏠 New Lead Alert</h1>
        <p style="color: #94a3b8; margin: 5px 0 0;">Property Dealer CRM</p>
      </div>
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
        <h2 style="color: #1e293b; margin-top: 0;">A new lead has been created</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 140px;">Name</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #1e293b;">${lead.name}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Email</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.email}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Phone</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.phone}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Property Interest</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.propertyInterest}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Budget</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b; font-weight: bold;">PKR ${(lead.budget / 1000000).toFixed(1)}M</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Priority</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9;"><span style="background: ${priorityColor}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 13px;">${lead.priority}</span></td></tr>
          <tr><td style="padding: 10px; color: #64748b;">Source</td><td style="padding: 10px; color: #1e293b;">${lead.source}</td></tr>
        </table>
      </div>
      <div style="background: #f8fafc; padding: 20px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none; text-align: center;">
        <p style="color: #94a3b8; font-size: 13px; margin: 0;">Property Dealer CRM System • Automated Notification</p>
      </div>
    </div>
  `;
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@propertycrm.com',
      to: adminEmail,
      subject: `🏠 New Lead: ${lead.name} (${lead.priority} Priority)`,
      html,
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

export async function sendLeadAssignmentEmail(lead, agent) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #059669 0%, #065f46 100%); padding: 30px; border-radius: 12px 12px 0 0;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px;">📋 Lead Assignment</h1>
        <p style="color: #a7f3d0; margin: 5px 0 0;">Property Dealer CRM</p>
      </div>
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
        <h2 style="color: #1e293b; margin-top: 0;">Hi ${agent.name},</h2>
        <p style="color: #475569;">A new lead has been assigned to you. Here are the details:</p>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 140px;">Client Name</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #1e293b;">${lead.name}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Email</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.email}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Phone</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.phone}</td></tr>
          <tr><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #64748b;">Property Interest</td><td style="padding: 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${lead.propertyInterest}</td></tr>
          <tr><td style="padding: 10px; color: #64748b;">Budget</td><td style="padding: 10px; color: #1e293b; font-weight: bold;">PKR ${(lead.budget / 1000000).toFixed(1)}M</td></tr>
        </table>
        <p style="color: #475569; margin-top: 20px;">Please follow up with this lead at your earliest convenience.</p>
      </div>
      <div style="background: #f8fafc; padding: 20px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none; text-align: center;">
        <p style="color: #94a3b8; font-size: 13px; margin: 0;">Property Dealer CRM System • Automated Notification</p>
      </div>
    </div>
  `;
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@propertycrm.com',
      to: agent.email,
      subject: `📋 New Lead Assigned: ${lead.name}`,
      html,
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}
