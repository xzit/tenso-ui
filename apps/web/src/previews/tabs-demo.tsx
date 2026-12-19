"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tabs = [
  { value: "details", title: "Details", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
  { value: "materials", title: "Materials", text: "Suspendisse varius enim in eros elementum tristique." },
  { value: "shipping", title: "Shipping", text: "Duis cursus, mi quis viverra ornare, eros dolor interdum nulla." },
];

export function TabsDemo() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-10">
      <Tabs defaultValue="details">
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="text-muted-foreground">
            {tab.text}
          </TabsContent>
        ))}
      </Tabs>
      <Tabs defaultValue="materials">
        <TabsList variant="underline">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="text-muted-foreground">
            {tab.text}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
