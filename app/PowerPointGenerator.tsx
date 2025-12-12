import { Container, ContainerItem } from '@/app/types';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import PptxGenJS from 'pptxgenjs';
import { Alert } from 'react-native';

export async function generatePowerPointFromItems(containers: Container[]) {
  try {
    const pptx = new PptxGenJS();
    
    // Set slide size to match template proportions
    pptx.defineLayout({ name: 'PRODUCT_TEMPLATE', width: 10.0, height: 7.5 });
    pptx.layout = 'PRODUCT_TEMPLATE';
    
    console.log("-----> containers: ", containers);
    
    // Flatten all items from all containers
    const allItems: ContainerItem[] = [];
    containers.forEach(container => {
      container.items.forEach(item => {
        allItems.push(item);
      });
    });
    
    console.log("-----> flattened items: ", allItems);
    
    // Process items in groups of 4 (for each slide)
    for (let i = 0; i < allItems.length; i += 4) {
      const slideItems = allItems.slice(i, i + 4);
      
      // Create slide
      const slide = pptx.addSlide();
      
      // ===== BACKGROUND AND BORDERS =====
      slide.background = { color: 'FFFFFF' };
      
      // ===== CUTTING GUIDES (DASHED LINES) =====
      // Outer border dashed lines
      slide.addShape(pptx.ShapeType.line, { 
        x: 0.1, y: 0.1, w: 9.8, h: 0, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      slide.addShape(pptx.ShapeType.line, { 
        x: 0.1, y: 7.4, w: 9.8, h: 0, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      slide.addShape(pptx.ShapeType.line, { 
        x: 0.1, y: 0.1, w: 0, h: 7.3, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      slide.addShape(pptx.ShapeType.line, { 
        x: 9.9, y: 0.1, w: 0, h: 7.3, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      
      // Middle horizontal line (separating top and bottom rows)
      slide.addShape(pptx.ShapeType.line, { 
        x: 0.1, y: 3.75, w: 9.8, h: 0, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      
      // Middle vertical line (separating left and right columns)
      slide.addShape(pptx.ShapeType.line, { 
        x: 5.0, y: 0.1, w: 0, h: 7.3, 
        line: { color: '999999', width: 1, dashType: 'dash' } 
      });
      
      // ===== SCISSORS ICONS =====
      const scissorPositions = [
        { x: 0.05, y: 0.05 },   // Top-left corner
        { x: 4.95, y: 0.05 },   // Top-middle
        { x: 9.85, y: 0.05 },   // Top-right corner
        { x: 9.85, y: 3.7 },    // Middle-right
        { x: 4.95, y: 3.7 },    // Middle-center
        { x: 0.05, y: 3.7 },    // Middle-left
        { x: 0.05, y: 7.35 },   // Bottom-left corner
        { x: 4.95, y: 7.35 },   // Bottom-middle
        { x: 9.85, y: 7.35 }    // Bottom-right corner
      ];
      
      scissorPositions.forEach(pos => {
        slide.addText('✂', {
          x: pos.x, y: pos.y, w: 0.15, h: 0.15,
          fontSize: 14, color: '666666'
        });
      });
      
      slide.addText('RED PAPER', {
        x: -0.2, y: 1.5, w: 1, h: 1.0,
        fontSize: 12, color: 'DC143C', bold: true,
        rotate: 270, align: 'center', valign: 'middle'
      });
      
      slide.addText('RED PAPER', {
        x: -0.2, y: 5.0, w: 1, h: 1.0,
        fontSize: 12, color: 'DC143C', bold: true,
        rotate: 270, align: 'center', valign: 'middle'
      });
      
      // Right side vertical "RED PAPER" labels - INCREASED WIDTH
      slide.addText('RED PAPER', {
        x: 9.2, y: 1.5, w: 1, h: 1.0,
        fontSize: 12, color: 'DC143C', bold: true,
        rotate: 90, align: 'center', valign: 'middle'
      });
      
      slide.addText('RED PAPER', {
        x: 9.2, y: 5.0, w: 1, h: 1.0,
        fontSize: 12, color: 'DC143C', bold: true,
        rotate: 90, align: 'center', valign: 'middle'
      });
      
      // ===== QUADRANT BOXES (REDUCED SIDEBAR WIDTH) =====
      const quadrantConfigs = [
        // Top-left
        { 
          box_x: 0.5, box_y: 0.5, box_w: 4.0, box_h: 2.8,
          sidebar_x: 0.5, sidebar_y: 0.5, sidebar_w: 0.6, sidebar_h: 2.8,
          content_x: 1.1, content_y: 0.5, content_w: 3.4, content_h: 2.8,
          skincare_x: 0.25, skincare_y: 0.7, skincare_w: 1.2, skincare_h: 2.4,
          skincare_rotate: 270
        },
        // Top-right
        { 
          box_x: 5.5, box_y: 0.5, box_w: 4.0, box_h: 2.8,
          sidebar_x: 5.5, sidebar_y: 0.5, sidebar_w: 0.6, sidebar_h: 2.8,
          content_x: 6.1, content_y: 0.5, content_w: 3.4, content_h: 2.8,
          skincare_x: 5.25, skincare_y: 0.7, skincare_w: 1.2, skincare_h: 2.4,
          skincare_rotate: 270
        },
        // Bottom-left  
        { 
          box_x: 0.5, box_y: 4.2, box_w: 4.0, box_h: 2.8,
          sidebar_x: 0.5, sidebar_y: 4.2, sidebar_w: 0.6, sidebar_h: 2.8,
          content_x: 1.1, content_y: 4.2, content_w: 3.4, content_h: 2.8,
          skincare_x: 0.25, skincare_y: 4.4, skincare_w: 1.2, skincare_h: 2.4,
          skincare_rotate: 270
        },
        // Bottom-right
        { 
          box_x: 5.5, box_y: 4.2, box_w: 4.0, box_h: 2.8,
          sidebar_x: 5.5, sidebar_y: 4.2, sidebar_w: 0.6, sidebar_h: 2.8,
          content_x: 6.1, content_y: 4.2, content_w: 3.4, content_h: 2.8,
          skincare_x: 5.25, skincare_y: 4.4, skincare_w: 1.2, skincare_h: 2.4,
          skincare_rotate: 270
        }
      ];
      
      // Create boxes for each quadrant
      for (let q = 0; q < 4; q++) {
        const item = slideItems[q];
        const config = quadrantConfigs[q];
        
        // Add sidebar rectangle
        slide.addShape(pptx.ShapeType.rect, {
          x: config.sidebar_x, y: config.sidebar_y, 
          w: config.sidebar_w, h: config.sidebar_h,
          fill: { color: 'FFFFFF' },
          line: { color: '000000', width: 2 }
        });
        
        // Add main content rectangle
        slide.addShape(pptx.ShapeType.rect, {
          x: config.content_x, y: config.content_y, 
          w: config.content_w, h: config.content_h,
          fill: { color: 'FFFFFF' },
          line: { color: '000000', width: 2 }
        });
        
        if (item) {
          // Vertical "SKINCARE" text in sidebar - FIXED HEIGHT
          slide.addText(item.type.toUpperCase(), {
            x: config.skincare_x, y: config.skincare_y, 
            w: config.skincare_w, h: config.skincare_h,
            fontSize: 14, color: '000000', bold: true,
            rotate: config.skincare_rotate, align: 'center', valign: 'middle'
          });
          
          // Item NAME
          slide.addText(item.name.toUpperCase(), {
            x: config.content_x + 0.1, y: config.content_y + 0.3,
            w: config.content_w - 0.2, h: 0.6,
            fontSize: 14, color: '000000', bold: true,
            align: 'center', valign: 'middle'
          });
          
          // Item TYPE
          slide.addText(item.type.toUpperCase(), {
            x: config.content_x + 0.1, y: config.content_y + 1.0,
            w: config.content_w - 0.2, h: 0.4,
            fontSize: 13, color: '666666', bold: true,
            align: 'center', valign: 'middle'
          });
          
          // Item DESCRIPTION  
          slide.addText(item.description.toUpperCase(), {
            x: config.content_x + 0.1, y: config.content_y + 1.6,
            w: config.content_w - 0.2, h: 0.8,
            fontSize: 12, color: '000000', bold: true,
            align: 'center', valign: 'middle'
          });
          
        } else {
          // Empty quadrant - show placeholder
          slide.addText('EMPTY', {
            x: config.skincare_x, y: config.skincare_y, 
            w: config.skincare_w, h: config.skincare_h,
            fontSize: 14, color: 'CCCCCC', bold: true,
            rotate: config.skincare_rotate, align: 'center', valign: 'middle'
          });
          
          // Placeholder content
          slide.addText(`NAME${q+1}`, {
            x: config.content_x + 0.1, y: config.content_y + 0.3,
            w: config.content_w - 0.2, h: 0.6,
            fontSize: 14, color: 'CCCCCC', bold: true,
            align: 'center', valign: 'middle'
          });
          
          slide.addText(`TYPE${q+1}`, {
            x: config.content_x + 0.1, y: config.content_y + 1.0,
            w: config.content_w - 0.2, h: 0.4,
            fontSize: 13, color: 'CCCCCC', bold: true,
            align: 'center', valign: 'middle'
          });
          
          slide.addText(`DESCRIPTION${q+1}`, {
            x: config.content_x + 0.1, y: config.content_y + 1.6,
            w: config.content_w - 0.2, h: 0.8,
            fontSize: 12, color: 'CCCCCC', bold: true,
            align: 'center', valign: 'middle'
          });
        }
      }
    }

    // If no items, create at least one empty template slide
    if (allItems.length === 0) {
      const slide = pptx.addSlide();
      slide.background = { color: 'FFFFFF' };
      
      // Add basic template structure for empty slide
      slide.addText('NO ITEMS AVAILABLE', {
        x: 2.5, y: 3.5, w: 5.0, h: 0.5,
        fontSize: 18, color: '999999', bold: true,
        align: 'center', valign: 'middle'
      });
    }

    // Save the PowerPoint file
    const fileName = `Products_Items_${Date.now()}.pptx`;
    const filePath = `${FileSystem.documentDirectory}${fileName}`;

    // Write the file
    const pptxBuffer = await pptx.write({ outputType: 'base64' });
    await FileSystem.writeAsStringAsync(filePath, pptxBuffer, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Share the file if sharing is available
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        dialogTitle: 'Share Product Item Catalog',
      });
    } else {
      Alert.alert('Success', `PowerPoint saved to ${filePath}`);
    }
  } catch (error) {
    console.error('Error generating PowerPoint:', error);
    Alert.alert('Error', 'Failed to generate PowerPoint');
  }
}