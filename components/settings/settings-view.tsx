"use client";

import { useState } from "react";
import { Save, Brain, Database, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/app/hooks/use-toast";

interface SettingsViewProps {
  initialSettings: {
    defaultModel: string;
    temperature: number;
    maxTokens: number;
    retrievalTopK: number;
    retrievalThreshold: number;
    systemPrompt: string | null;
  } | null;
  user: { name?: string | null; email: string; image?: string | null };
}

export function SettingsView({ initialSettings, user }: SettingsViewProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("model");

  const [modelSettings, setModelSettings] = useState({
    // defaultModel: initialSettings?.defaultModel || "nemotron3:ultra",
    defaultModel: initialSettings?.defaultModel || "llama3:latest",
    temperature: initialSettings?.temperature ?? 0.7,
    maxTokens: initialSettings?.maxTokens ?? 4096,
  });

  const [ragSettings, setRagSettings] = useState({
    retrievalTopK: initialSettings?.retrievalTopK ?? 5,
    retrievalThreshold: initialSettings?.retrievalThreshold ?? 0.7,
    systemPrompt: initialSettings?.systemPrompt || "",
  });

  const [profile, setProfile] = useState({
    name: user.name || "",
    email: user.email,
  });

  const handleSave = async (section: string) => {
    setIsSaving(true);
    try {
      const data = section === "model" ? modelSettings : section === "rag" ? ragSettings : profile;
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, data }),
      });
      if (!response.ok) throw new Error("Failed to save");
      toast({ title: "Settings saved" });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure your AI Research Assistant</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="w-full">
          <TabsTrigger value="profile" className="flex-1"><User className="w-4 h-4 mr-2" />Profile</TabsTrigger>
          <TabsTrigger value="model" className="flex-1"><Brain className="w-4 h-4 mr-2" />Model</TabsTrigger>
          <TabsTrigger value="rag" className="flex-1"><Database className="w-4 h-4 mr-2" />RAG</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Manage your account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={profile.name} onChange={e => setProfile(prev => ({ ...prev, name: e.target.value }))} placeholder="Your name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={profile.email} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>
              <Button onClick={() => handleSave("profile")} disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" /> Save Profile
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="model">
          <Card>
            <CardHeader>
              <CardTitle>Model Settings</CardTitle>
              <CardDescription>Configure LLM behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Default Model</Label>
                <select
                  value={modelSettings.defaultModel}
                  onChange={e => setModelSettings(prev => ({ ...prev, defaultModel: e.target.value }))}
                  className="w-full max-w-md h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {/* <option value="nemotron3:ultra">Nemotron 3 Ultra</option>
                   */}
                  <option value="llama3:latest">
                    Llama 3
                  </option>
                  <option value="llama3.1:70b">Llama 3.1 70B</option>
                  <option value="mistral-large">Mistral Large</option>
                </select>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Temperature: {modelSettings.temperature.toFixed(1)}</Label>
                <input type="range" min="0" max="2" step="0.1" value={modelSettings.temperature} onChange={e => setModelSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))} className="w-full max-w-md" />
                <p className="text-xs text-muted-foreground">Higher = more creative, Lower = more focused</p>
              </div>
              <div className="space-y-2">
                <Label>Max Tokens: {modelSettings.maxTokens}</Label>
                <input type="range" min="512" max="8192" step="512" value={modelSettings.maxTokens} onChange={e => setModelSettings(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))} className="w-full max-w-md" />
              </div>
              <Button onClick={() => handleSave("model")} disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" /> Save Model Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rag">
          <Card>
            <CardHeader>
              <CardTitle>RAG Settings</CardTitle>
              <CardDescription>Configure Retrieval-Augmented Generation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Top K Results: {ragSettings.retrievalTopK}</Label>
                <input type="range" min="1" max="20" step="1" value={ragSettings.retrievalTopK} onChange={e => setRagSettings(prev => ({ ...prev, retrievalTopK: parseInt(e.target.value) }))} className="w-full max-w-md" />
                <p className="text-xs text-muted-foreground">Number of document chunks to retrieve</p>
              </div>
              <div className="space-y-2">
                <Label>Similarity Threshold: {ragSettings.retrievalThreshold.toFixed(2)}</Label>
                <input type="range" min="0" max="1" step="0.05" value={ragSettings.retrievalThreshold} onChange={e => setRagSettings(prev => ({ ...prev, retrievalThreshold: parseFloat(e.target.value) }))} className="w-full max-w-md" />
                <p className="text-xs text-muted-foreground">Minimum similarity score (0-1) for retrieved chunks</p>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="systemPrompt">Custom System Prompt (Optional)</Label>
                <Textarea id="systemPrompt" value={ragSettings.systemPrompt} onChange={e => setRagSettings(prev => ({ ...prev, systemPrompt: e.target.value }))} placeholder="Additional instructions for the AI..." rows={6} className="font-mono text-sm" />
              </div>
              <Button onClick={() => handleSave("rag")} disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" /> Save RAG Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
